from enum import Enum
from src.users.models import User
from src.languages.utils import get_approved_language_permissions
from sqlmodel import Session, func, select
from .models import Note, NotesGroup

# notes

def _get_group_permissions(session: Session, user: User, group_id: int):
    group = session.get(NotesGroup, group_id)
    if group is None or group.language_id is None:
        return None, None

    permissions = get_approved_language_permissions(
        session, user.id, group.language_id
    )
    return group, permissions


def get_note_db(session: Session, user: User, group_id: int, note_id: int):
    group, permissions = _get_group_permissions(session, user, group_id)
    if group is None or permissions is None:
        return None

    return session.exec(
        select(Note)
        .where(Note.group_id == group_id)
        .where(Note.id == note_id)
    ).first()

def get_notes_db(session: Session, user: User, language: int, limit: int = 50, offset: int = 0):
    if get_approved_language_permissions(session, user.id, language) is None:
        return None

    return session.exec(
        select(Note)
        .join(NotesGroup)
        .where(NotesGroup.language_id == language)
        .order_by(Note.position.desc())
        .limit(limit)
        .offset(offset)
    ).all()

def get_notes_by_group_db(session: Session, user: User, language: int, group_id: int | None = None, limit: int = 50, offset: int = 0):
    if group_id is None:
        notes = get_notes_db(session, user=user, language=language, limit=limit, offset=offset)
    else:
        group, permissions = _get_group_permissions(session, user, group_id)
        if (
            group is None
            or permissions is None
            or group.language_id != language
        ):
            return None

        notes = session.exec(
            select(Note)
            .join(NotesGroup)
            .where(NotesGroup.language_id == language, Note.group_id == group_id)
            .order_by(Note.position.desc())
            .limit(limit)
            .offset(offset)
        ).all() 
        
    return notes

def create_note_db(
    user: User,
    session: Session,
    name: str,
    group_id: int,
):
    
    group, permissions = _get_group_permissions(session, user, group_id)
    if group is None or permissions is None or not permissions.can_write:
        return None
    
    max_position = session.exec(select(func.max(Note.position))).first()
    position = (max_position or 0) + 1

    note = Note(
        name=name,
        content="",
        group_id=group_id,
        user_id=user.id,
        position=position
    )
    if note is None:
        return None

    session.add(note)
    session.commit()
    session.refresh(note)

    return note


def delete_note_db(session: Session, user: User, id: int):
    note = session.exec(select(Note).where(Note.id == id)).first()
    if note is None:
        return None
    _, permissions = _get_group_permissions(session, user, note.group_id)
    if permissions is None or not (
        permissions.can_delete
        or (permissions.can_write and note.user_id == user.id)
    ):
        return None

    session.delete(note)
    session.commit()

    return note

def update_note_db(
    user: User,
    session: Session,
    id: int,
    name: str | None = None,
    content: str | None = None,
    group_id: int | None = None
):
    note = session.exec(select(Note).where(Note.id == id)).first()
    if note is None:
        return None

    original_group, permissions = _get_group_permissions(
        session, user, note.group_id
    )
    if permissions is None or not (
        permissions.can_edit
        or (permissions.can_write and note.user_id == user.id)
    ):
        return None

    if name is not None:
        note.name = name
    if content is not None:
        note.content = content
    if group_id is not None:
        target_group, target_permissions = _get_group_permissions(
            session, user, group_id
        )
        if (
            target_group is None
            or target_permissions is None
            or target_group.language_id != original_group.language_id
            or not target_permissions.can_write
        ):
            return None
        note.group_id = group_id

    session.add(note)
    session.commit()
    session.refresh(note)

    return note

def reorder_notes_db(session: Session, user: User, ordered_ids: list[int]):
    notes = session.exec(select(Note).where(Note.id.in_(ordered_ids))).all()
    note_map = {note.id: note for note in notes}
    if len(ordered_ids) != len(set(ordered_ids)) or len(notes) != len(ordered_ids):
        return None

    group_ids = {note.group_id for note in notes}
    if len(group_ids) > 1:
        return None

    if notes:
        _, permissions = _get_group_permissions(session, user, notes[0].group_id)
        if permissions is None or any(
            not permissions.can_edit
            and not (permissions.can_write and note.user_id == user.id)
            for note in notes
        ):
            return None

    for index, note_id in enumerate(ordered_ids):
        if note_id in note_map:
            note_map[note_id].position = len(ordered_ids) - index
            session.add(note_map[note_id])

    session.commit()

    return list(note_map.values())

# groups

def get_group_db(session: Session, user: User, id: int):
    group = session.exec(select(NotesGroup).where(NotesGroup.id == id)).first()
    if group is None:
        return None

    _, permissions = _get_group_permissions(session, user, id)
    if permissions is None:
        return None

    return group

def get_groups_db(session: Session, user: User, language: int, limit: int = 50, offset: int = 0):
    if get_approved_language_permissions(session, user.id, language) is None:
        return None

    return session.exec(
        select(NotesGroup)
        .where(NotesGroup.language_id == language)
        .order_by(NotesGroup.position.desc())
        .limit(limit)
        .offset(offset)
    ).all()

def create_group_db(
    user: User,
    session: Session,
    name: str,
    language: int,
):
    permissions = get_approved_language_permissions(session, user.id, language)
    if permissions is None or not permissions.can_write:
        return None

    max_position = session.exec(select(func.max(NotesGroup.position))).first()
    position = (max_position or 0) + 1
    
    group = NotesGroup(language_id=language, name=name, position=position, user_id=user.id)

    if group is None:
        return None
    
    session.add(group)
    session.commit()
    session.refresh(group)

    return group

def delete_group_db(
    user: User,
    session: Session,
    id: int,
):
    group = session.exec(select(NotesGroup).where(NotesGroup.id == id)).first()
    if group is None:
        return None

    permissions = get_approved_language_permissions(
        session, user.id, group.language_id
    )
    if permissions is None or not (
        permissions.can_delete
        or (permissions.can_write and group.user_id == user.id)
    ):
        return None
    if not permissions.can_delete and session.exec(
        select(Note.id).where(
            Note.group_id == id,
            Note.user_id != user.id,
        )
    ).first() is not None:
        return None

    session.delete(group)
    session.commit()

    return group

def update_group_db(
    user: User,
    session: Session,
    id: int,
    language: int | None = None,
    name: str | None = None
):
    group = session.exec(select(NotesGroup).where(NotesGroup.id == id)).first()
    if group is None:
        return None
    permissions = get_approved_language_permissions(
        session, user.id, group.language_id
    )
    if permissions is None or not (
        permissions.can_edit
        or (permissions.can_write and group.user_id == user.id)
    ):
        return None
    if language is not None and language != group.language_id:
        return None
    if name is not None:
        group.name = name

    session.add(group)
    session.commit()
    session.refresh(group)

    return group

def reorder_groups_db(session: Session, user: User, ordered_ids: list[int]):
    groups = session.exec(select(NotesGroup).where(NotesGroup.id.in_(ordered_ids))).all()
    group_map = {group.id: group for group in groups}
    if len(ordered_ids) != len(set(ordered_ids)) or len(groups) != len(ordered_ids):
        return None

    language_ids = {group.language_id for group in groups}
    if len(language_ids) > 1:
        return None

    if groups:
        permissions = get_approved_language_permissions(
            session, user.id, groups[0].language_id
        )
        if permissions is None or any(
            not permissions.can_edit
            and not (permissions.can_write and group.user_id == user.id)
            for group in groups
        ):
            return None

    for index, group_id in enumerate(ordered_ids):
        if group_id in group_map:
            group_map[group_id].position = len(ordered_ids) - index
            session.add(group_map[group_id])

    session.commit()

    return list(group_map.values())