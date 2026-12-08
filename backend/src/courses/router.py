from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from src.dependencies import SessionDep, UserDep
from .service import (
    create_course_db,
    create_course_item_db,
    create_course_part_db,
    delete_course_db,
    delete_course_item_db,
    delete_course_part_db,
    get_course_db,
    get_course_progress_db,
    list_courses_db,
    reorder_course_items_db,
    reorder_course_parts_db,
    save_course_progress_db,
    update_course_db,
    update_course_item_db,
    update_course_part_db,
)

router = APIRouter(
    prefix="/courses",
    tags=["Courses"],
)


class CourseCreate(BaseModel):
    name: str
    language_id: int
    description: str | None = None
    image_url: str | None = None
    is_public: bool = False


class CourseUpdate(BaseModel):
    name: str | None = None
    language_id: int | None = None
    description: str | None = None
    image_url: str | None = None
    is_public: bool | None = None


class CoursePartCreate(BaseModel):
    name: str


class CoursePartUpdate(BaseModel):
    name: str


class FormSentenceItemCreate(BaseModel):
    item_type: Literal["form_sentence"] = "form_sentence"
    translation: str = ""
    answers: list[list[dict[str, str | bool]]]
    reversed_answers: list[list[dict[str, str | bool]]]
    extra_words: list[str] = Field(default_factory=list)
    reversed_extra_words: list[str] = Field(default_factory=list)


class FormSentenceItemUpdate(BaseModel):
    translation: str | None = None
    answers: list[list[dict[str, str | bool]]] | None = None
    reversed_answers: list[list[dict[str, str | bool]]] | None = None
    extra_words: list[str] | None = None
    reversed_extra_words: list[str] | None = None


class CourseProgressUpdate(BaseModel):
    current_item_id: int | None = None
    is_completed: bool = False


@router.get("/")
def get_courses(user=UserDep, session=SessionDep):
    return list_courses_db(user=user, session=session)


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_course(payload: CourseCreate, user=UserDep, session=SessionDep):
    course = create_course_db(user=user, session=session, **payload.dict())
    if course is None:
        raise HTTPException(status_code=404, detail="Language not found")
    return course


@router.get("/{course_id}")
def get_course(course_id: int, user=UserDep, session=SessionDep):
    course = get_course_db(user=user, session=session, course_id=course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


@router.patch("/{course_id}")
def update_course(
    course_id: int,
    payload: CourseUpdate,
    user=UserDep,
    session=SessionDep,
):
    updates = payload.dict(exclude_unset=True)
    if updates.get("language_id") is None and "language_id" in updates:
        raise HTTPException(status_code=400, detail="language_id cannot be null")
    course = update_course_db(user, session, course_id, updates)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found or not editable")
    return course


@router.delete("/{course_id}")
def delete_course(course_id: int, user=UserDep, session=SessionDep):
    course = delete_course_db(user=user, session=session, course_id=course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found or not owned by user")
    return course


@router.post("/{course_id}/parts", status_code=status.HTTP_201_CREATED)
def create_course_part(
    course_id: int,
    payload: CoursePartCreate,
    user=UserDep,
    session=SessionDep,
):
    part = create_course_part_db(user, session, course_id, payload.name)
    if part is None:
        raise HTTPException(status_code=404, detail="Course not found or not editable")
    return part


@router.put("/{course_id}/parts/reorder")
def reorder_course_parts(
    course_id: int,
    ordered_ids: list[int],
    user=UserDep,
    session=SessionDep,
):
    parts = reorder_course_parts_db(user, session, course_id, ordered_ids)
    if parts is None:
        raise HTTPException(status_code=400, detail="Invalid part order or course not editable")
    return parts


@router.put("/parts/{part_id}")
def update_course_part(
    part_id: int,
    payload: CoursePartUpdate,
    user=UserDep,
    session=SessionDep,
):
    part = update_course_part_db(user, session, part_id, payload.name)
    if part is None:
        raise HTTPException(status_code=404, detail="Part not found or not editable")
    return part


@router.delete("/parts/{part_id}")
def delete_course_part(part_id: int, user=UserDep, session=SessionDep):
    part = delete_course_part_db(user, session, part_id)
    if part is None:
        raise HTTPException(status_code=404, detail="Part not found or not deletable")
    return part


@router.post("/parts/{part_id}/items", status_code=status.HTTP_201_CREATED)
def create_course_item(
    part_id: int,
    payload: FormSentenceItemCreate,
    user=UserDep,
    session=SessionDep,
):
    item = create_course_item_db(
        user=user,
        session=session,
        part_id=part_id,
        translation=payload.translation,
        answers=payload.answers,
        reversed_answers=payload.reversed_answers,
        extra_words=payload.extra_words,
        reversed_extra_words=payload.reversed_extra_words,
        item_type=payload.item_type,
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Part not found or not editable")
    return item


@router.put("/parts/{part_id}/items/reorder")
def reorder_course_items(
    part_id: int,
    ordered_ids: list[int],
    user=UserDep,
    session=SessionDep,
):
    items = reorder_course_items_db(user, session, part_id, ordered_ids)
    if items is None:
        raise HTTPException(status_code=400, detail="Invalid item order or part not editable")
    return items


@router.patch("/items/{item_id}")
def update_course_item(
    item_id: int,
    payload: FormSentenceItemUpdate,
    user=UserDep,
    session=SessionDep,
):
    item = update_course_item_db(user, session, item_id, payload.dict(exclude_unset=True))
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found or not editable")
    return item


@router.delete("/items/{item_id}")
def delete_course_item(item_id: int, user=UserDep, session=SessionDep):
    item = delete_course_item_db(user, session, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found or not deletable")
    return item


@router.get("/{course_id}/progress")
def get_course_progress(course_id: int, user=UserDep, session=SessionDep):
    progress = get_course_progress_db(user=user, session=session, course_id=course_id)
    if progress is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return progress


@router.put("/{course_id}/progress")
def save_course_progress(
    course_id: int,
    payload: CourseProgressUpdate,
    user=UserDep,
    session=SessionDep,
):
    progress = save_course_progress_db(
        user=user,
        session=session,
        course_id=course_id,
        current_item_id=payload.current_item_id,
        is_completed=payload.is_completed,
    )
    if progress is None:
        raise HTTPException(status_code=404, detail="Course or current item not found")
    return progress
