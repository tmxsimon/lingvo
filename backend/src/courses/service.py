from datetime import datetime, timezone

from sqlalchemy import or_
from sqlmodel import Session, func, select

from src.languages.models import Language, LanguageUserPermissions
from src.languages.utils import get_approved_language_permissions
from src.users.models import User
from .models import (
    Course,
    CourseItem,
    CoursePart,
    CourseUserPermissions,
    FormSentenceItem,
    UserCourseProgress,
)


def _get_permission(session: Session, user_id: int, course_id: int):
    return session.exec(
        select(CourseUserPermissions).where(
            CourseUserPermissions.course_id == course_id,
            CourseUserPermissions.user_id == user_id,
            CourseUserPermissions.is_approved,
        )
    ).first()


def _has_language_membership(session: Session, user_id: int, language_id: int) -> bool:
    permission = session.exec(
        select(LanguageUserPermissions).where(
            LanguageUserPermissions.language_id == language_id,
            LanguageUserPermissions.user_id == user_id,
            LanguageUserPermissions.is_approved,
        )
    ).first()
    return permission is not None


def _get_accessible_course(session: Session, user_id: int, course_id: int):
    course = session.get(Course, course_id)
    if course is None:
        return None, None

    permission = _get_permission(session, user_id, course_id)
    if (
        not course.is_public
        and permission is None
        and not _has_language_membership(session, user_id, course.language_id)
    ):
        return None, None

    return course, permission


def _can_manage_course(permission: CourseUserPermissions | None) -> bool:
    return permission is not None and (
        permission.is_owner or permission.can_edit_course
    )


def _can_add_content(permission: CourseUserPermissions | None) -> bool:
    return permission is not None and (
        permission.is_owner
        or permission.can_edit_course
        or permission.can_edit
        or permission.can_write
    )


def _can_edit_content(permission: CourseUserPermissions | None, owner_id: int, user_id: int) -> bool:
    return permission is not None and (
        permission.is_owner
        or permission.can_edit_course
        or permission.can_edit
        or (permission.can_write and owner_id == user_id)
    )


def _can_delete_content(permission: CourseUserPermissions | None, owner_id: int, user_id: int) -> bool:
    return permission is not None and (
        permission.is_owner
        or permission.can_edit_course
        or permission.can_delete
        or (permission.can_write and owner_id == user_id)
    )


def _course_summary(course: Course) -> dict:
    return {
        "id": course.id,
        "name": course.name,
        "description": course.description,
        "image_url": course.image_url,
        "language_id": course.language_id,
        "is_public": course.is_public,
        "created_at": course.created_at,
    }


def _item_data(session: Session, item: CourseItem) -> dict:
    sentence = session.exec(
        select(FormSentenceItem).where(FormSentenceItem.course_item_id == item.id)
    ).first()
    return {
        "id": item.id,
        "item_type": item.item_type,
        "user_id": item.user_id,
        "part_id": item.part_id,
        "position": item.position,
        "created_at": item.created_at,
        "form_sentence_item": None if sentence is None else {
            "id": sentence.id,
            "translation": sentence.translation,
            "answers": sentence.answers,
            "reversed_answers": sentence.reversed_answers,
            "extra_words": sentence.extra_words,
            "reversed_extra_words": sentence.reversed_extra_words,
        },
    }


def _part_data(session: Session, part: CoursePart, include_items: bool = True) -> dict:
    data = {
        "id": part.id,
        "name": part.name,
        "user_id": part.user_id,
        "course_id": part.course_id,
        "position": part.position,
        "created_at": part.created_at,
    }
    if include_items:
        items = session.exec(
            select(CourseItem)
            .where(CourseItem.part_id == part.id)
            .order_by(CourseItem.position.desc())
        ).all()
        data["items"] = [_item_data(session, item) for item in items]
    return data


def list_courses_db(user: User, session: Session) -> list[dict]:
    permission_course_ids = session.exec(
        select(CourseUserPermissions.course_id).where(
            CourseUserPermissions.user_id == user.id,
            CourseUserPermissions.is_approved,
        )
    ).all()
    language_ids = session.exec(
        select(LanguageUserPermissions.language_id).where(
            LanguageUserPermissions.user_id == user.id,
            LanguageUserPermissions.is_approved,
        )
    ).all()

    visibility_filters = [Course.is_public]
    if permission_course_ids:
        visibility_filters.append(Course.id.in_(permission_course_ids))
    if language_ids:
        visibility_filters.append(Course.language_id.in_(language_ids))

    statement = select(Course).where(or_(*visibility_filters))

    courses = session.exec(statement.order_by(Course.created_at.desc())).all()
    return [_course_summary(course) for course in courses]


def get_course_db(user: User, session: Session, course_id: int):
    course, _ = _get_accessible_course(session, user.id, course_id)
    if course is None:
        return None

    data = _course_summary(course)
    parts = session.exec(
        select(CoursePart)
        .where(CoursePart.course_id == course_id)
        .order_by(CoursePart.position.desc())
    ).all()
    data["parts"] = [_part_data(session, part) for part in parts]
    return data


def create_course_db(
    user: User,
    session: Session,
    name: str,
    language_id: int,
    description: str | None = None,
    image_url: str | None = None,
    is_public: bool = False,
):
    language_permissions = get_approved_language_permissions(
        session, user.id, language_id
    )
    if language_permissions is None or not language_permissions.can_write:
        return None

    course = Course(
        name=name,
        language_id=language_id,
        description=description,
        image_url=image_url,
        is_public=is_public,
    )
    session.add(course)
    session.flush()

    session.add(CourseUserPermissions(
        course_id=course.id,
        grantor_id=user.id,
        user_id=user.id,
        can_write=True,
        can_edit=True,
        can_delete=True,
        can_share=True,
        can_edit_permissions=True,
        can_edit_course=True,
        is_owner=True,
        is_approved=True,
    ))
    session.commit()
    session.refresh(course)
    return _course_summary(course)


def update_course_db(user: User, session: Session, course_id: int, updates: dict):
    course, permission = _get_accessible_course(session, user.id, course_id)
    if course is None or not _can_manage_course(permission):
        return None

    allowed_fields = {"name", "description", "image_url", "language_id", "is_public"}
    for key, value in updates.items():
        if key not in allowed_fields:
            continue
        if key == "language_id":
            language_permissions = get_approved_language_permissions(
                session, user.id, value
            )
            if language_permissions is None or not language_permissions.can_write:
                return None
        setattr(course, key, value)

    session.add(course)
    session.commit()
    session.refresh(course)
    return _course_summary(course)


def delete_course_db(user: User, session: Session, course_id: int):
    course, permission = _get_accessible_course(session, user.id, course_id)
    if course is None or permission is None or not permission.is_owner:
        return None

    result = _course_summary(course)
    session.delete(course)
    session.commit()
    return result


def create_course_part_db(user: User, session: Session, course_id: int, name: str):
    course, permission = _get_accessible_course(session, user.id, course_id)
    if course is None or not _can_add_content(permission):
        return None

    max_position = session.exec(
        select(func.max(CoursePart.position)).where(CoursePart.course_id == course_id)
    ).first()
    part = CoursePart(
        name=name,
        user_id=user.id,
        course_id=course_id,
        position=(max_position or 0) + 1,
    )
    session.add(part)
    session.commit()
    session.refresh(part)
    return _part_data(session, part, include_items=False)


def update_course_part_db(user: User, session: Session, part_id: int, name: str):
    part = session.get(CoursePart, part_id)
    if part is None:
        return None
    course, permission = _get_accessible_course(session, user.id, part.course_id)
    if course is None or not _can_edit_content(permission, part.user_id, user.id):
        return None

    part.name = name
    session.add(part)
    session.commit()
    session.refresh(part)
    return _part_data(session, part, include_items=False)


def delete_course_part_db(user: User, session: Session, part_id: int):
    part = session.get(CoursePart, part_id)
    if part is None:
        return None
    course, permission = _get_accessible_course(session, user.id, part.course_id)
    if course is None or not _can_delete_content(permission, part.user_id, user.id):
        return None

    result = _part_data(session, part, include_items=False)
    session.delete(part)
    session.commit()
    return result


def reorder_course_parts_db(user: User, session: Session, course_id: int, ordered_ids: list[int]):
    course, permission = _get_accessible_course(session, user.id, course_id)
    if course is None or not _can_manage_course(permission):
        return None

    parts = session.exec(select(CoursePart).where(CoursePart.course_id == course_id)).all()
    part_map = {part.id: part for part in parts}
    if len(ordered_ids) != len(set(ordered_ids)) or set(ordered_ids) != set(part_map):
        return None

    temporary_position = max((part.position for part in parts), default=0) + len(parts) + 1
    for index, part_id in enumerate(ordered_ids):
        part_map[part_id].position = temporary_position + index
        session.add(part_map[part_id])
    session.flush()

    for index, part_id in enumerate(ordered_ids):
        part_map[part_id].position = len(ordered_ids) - index
        session.add(part_map[part_id])
    session.commit()
    return [_part_data(session, part_map[part_id], include_items=False) for part_id in ordered_ids]


def create_course_item_db(
    user: User,
    session: Session,
    part_id: int,
    translation: str,
    answers: list[list[dict]],
    reversed_answers: list[list[dict]],
    extra_words: list[str],
    reversed_extra_words: list[str],
    item_type: str = "form_sentence",
):
    if item_type != "form_sentence":
        return None

    part = session.get(CoursePart, part_id)
    if part is None:
        return None
    course, permission = _get_accessible_course(session, user.id, part.course_id)
    if course is None or not _can_add_content(permission):
        return None

    max_position = session.exec(
        select(func.max(CourseItem.position)).where(CourseItem.part_id == part_id)
    ).first()
    item = CourseItem(
        item_type=item_type,
        user_id=user.id,
        part_id=part_id,
        position=(max_position or 0) + 1,
    )
    session.add(item)
    session.flush()

    sentence_item = FormSentenceItem(
        course_item_id=item.id,
        translation=translation,
        answers=answers,
        reversed_answers=reversed_answers,
        extra_words=extra_words,
        reversed_extra_words=reversed_extra_words,
    )
    session.add(sentence_item)
    session.commit()
    session.refresh(item)
    return _item_data(session, item)


def update_course_item_db(
    user: User,
    session: Session,
    item_id: int,
    updates: dict,
):
    item = session.get(CourseItem, item_id)
    if item is None:
        return None
    part = session.get(CoursePart, item.part_id)
    course, permission = _get_accessible_course(session, user.id, part.course_id)
    if course is None or not _can_edit_content(permission, item.user_id, user.id):
        return None

    sentence_item = session.exec(
        select(FormSentenceItem).where(FormSentenceItem.course_item_id == item_id)
    ).first()
    if sentence_item is None:
        return None

    for key in (
        "translation",
        "answers",
        "reversed_answers",
        "extra_words",
        "reversed_extra_words",
    ):
        if key in updates:
            setattr(sentence_item, key, updates[key])

    session.add(sentence_item)
    session.commit()
    session.refresh(item)
    return _item_data(session, item)


def delete_course_item_db(user: User, session: Session, item_id: int):
    item = session.get(CourseItem, item_id)
    if item is None:
        return None
    part = session.get(CoursePart, item.part_id)
    course, permission = _get_accessible_course(session, user.id, part.course_id)
    if course is None or not _can_delete_content(permission, item.user_id, user.id):
        return None

    result = _item_data(session, item)
    session.delete(item)
    session.commit()
    return result


def reorder_course_items_db(user: User, session: Session, part_id: int, ordered_ids: list[int]):
    part = session.get(CoursePart, part_id)
    if part is None:
        return None
    course, permission = _get_accessible_course(session, user.id, part.course_id)
    if course is None or not _can_manage_course(permission):
        return None

    items = session.exec(select(CourseItem).where(CourseItem.part_id == part_id)).all()
    item_map = {item.id: item for item in items}
    if len(ordered_ids) != len(set(ordered_ids)) or set(ordered_ids) != set(item_map):
        return None

    temporary_position = max((item.position for item in items), default=0) + len(items) + 1
    for index, item_id in enumerate(ordered_ids):
        item_map[item_id].position = temporary_position + index
        session.add(item_map[item_id])
    session.flush()

    for index, item_id in enumerate(ordered_ids):
        item_map[item_id].position = len(ordered_ids) - index
        session.add(item_map[item_id])
    session.commit()
    return [_item_data(session, item_map[item_id]) for item_id in ordered_ids]


def get_course_progress_db(user: User, session: Session, course_id: int):
    course, _ = _get_accessible_course(session, user.id, course_id)
    if course is None:
        return None

    progress = session.exec(
        select(UserCourseProgress).where(
            UserCourseProgress.course_id == course_id,
            UserCourseProgress.user_id == user.id,
        )
    ).first()
    if progress is None:
        return {
            "course_id": course_id,
            "user_id": user.id,
            "current_item_id": None,
            "is_completed": False,
        }
    return {
        "id": progress.id,
        "course_id": progress.course_id,
        "user_id": progress.user_id,
        "current_item_id": progress.current_item_id,
        "is_completed": progress.is_completed,
        "created_at": progress.created_at,
        "updated_at": progress.updated_at,
    }


def save_course_progress_db(
    user: User,
    session: Session,
    course_id: int,
    current_item_id: int | None,
    is_completed: bool,
):
    course, _ = _get_accessible_course(session, user.id, course_id)
    if course is None:
        return None

    if current_item_id is not None:
        item = session.exec(
            select(CourseItem)
            .join(CoursePart)
            .where(
                CourseItem.id == current_item_id,
                CoursePart.course_id == course_id,
            )
        ).first()
        if item is None:
            return None

    progress = session.exec(
        select(UserCourseProgress).where(
            UserCourseProgress.course_id == course_id,
            UserCourseProgress.user_id == user.id,
        )
    ).first()
    now = datetime.now(timezone.utc)
    if progress is None:
        progress = UserCourseProgress(
            user_id=user.id,
            course_id=course_id,
            current_item_id=current_item_id,
            is_completed=is_completed,
            created_at=now,
            updated_at=now,
        )
    else:
        progress.current_item_id = current_item_id
        progress.is_completed = is_completed
        progress.updated_at = now

    session.add(progress)
    session.commit()
    session.refresh(progress)
    return {
        "id": progress.id,
        "course_id": progress.course_id,
        "user_id": progress.user_id,
        "current_item_id": progress.current_item_id,
        "is_completed": progress.is_completed,
        "created_at": progress.created_at,
        "updated_at": progress.updated_at,
    }
