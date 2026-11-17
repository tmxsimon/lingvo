from datetime import datetime, timezone

from sqlalchemy import JSON, Column, UniqueConstraint
from sqlmodel import Field, Relationship, SQLModel

class Course(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    description: str | None = None
    image_url: str | None = None
    language_id: int = Field(foreign_key="language.id")
    language: "Language" = Relationship(back_populates="courses")
    parts: list["CoursePart"] = Relationship(back_populates="course", cascade_delete=True)
    user_permissions: list["CourseUserPermissions"] = Relationship(back_populates="course", cascade_delete=True)
    progress: list["UserCourseProgress"] = Relationship(back_populates="course", cascade_delete=True)
    is_public: bool = Field(default=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CourseUserPermissions(SQLModel, table=True):
    __tablename__ = "course_user_permissions"
    __table_args__ = (
        UniqueConstraint("course_id", "user_id", name="uq_course_user_permissions_course_user"),
    )

    id: int | None = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="course.id")
    course: Course = Relationship(back_populates="user_permissions")
    grantor_id: int = Field(foreign_key="user.id")
    user_id: int = Field(foreign_key="user.id")
    user: "User" = Relationship(
        back_populates="courses_permissions",
        sa_relationship_kwargs={"foreign_keys": "[CourseUserPermissions.user_id]"},
    )

    can_write: bool = Field(default=False)
    can_edit: bool = Field(default=False)
    can_delete: bool = Field(default=False)
    can_share: bool = Field(default=False)
    can_edit_permissions: bool = Field(default=False)
    can_edit_course: bool = Field(default=False)
    is_owner: bool = Field(default=False)
    is_approved: bool = Field(default=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CoursePart(SQLModel, table=True):
    __tablename__ = "course_part"
    __table_args__ = (
        UniqueConstraint("course_id", "position", name="uq_course_part_course_position"),
    )

    id: int | None = Field(default=None, primary_key=True)
    name: str
    user_id: int = Field(foreign_key="user.id")
    user: "User" = Relationship(back_populates="created_course_parts")
    course_id: int = Field(foreign_key="course.id")
    course: Course = Relationship(back_populates="parts")
    items: list["CourseItem"] = Relationship(back_populates="part", cascade_delete=True)
    position: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class FormSentenceItem(SQLModel, table=True):
    __tablename__ = "form_sentence_item"

    id: int | None = Field(default=None, primary_key=True)
    course_item_id: int = Field(foreign_key="course_item.id", unique=True)
    course_item: CourseItem = Relationship(back_populates="form_sentence_item")
    translation: str = Field(default="")
    answers: list[list[dict[str, str | bool]]] = Field(
        default_factory=list,
        sa_column=Column(JSON, nullable=False),
    )
    reversed_answers: list[list[dict[str, str | bool]]] = Field(
        default_factory=list,
        sa_column=Column(JSON, nullable=False),
    )
    extra_words: list[str] = Field(
        default_factory=list,
        sa_column=Column(JSON, nullable=False),
    )
    reversed_extra_words: list[str] = Field(
        default_factory=list,
        sa_column=Column(JSON, nullable=False),
    )


class CourseItem(SQLModel, table=True):
    __tablename__ = "course_item"
    __table_args__ = (
        UniqueConstraint("part_id", "position", name="uq_course_item_part_position"),
    )

    id: int | None = Field(default=None, primary_key=True)
    item_type: str = Field(default="form_sentence")
    user_id: int = Field(foreign_key="user.id")
    user: "User" = Relationship(back_populates="created_course_items")
    part_id: int = Field(foreign_key="course_part.id")
    part: CoursePart = Relationship(back_populates="items")
    position: int
    form_sentence_item: FormSentenceItem | None = Relationship(
        back_populates="course_item",
        cascade_delete=True,
    )
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserCourseProgress(SQLModel, table=True):
    __tablename__ = "user_course_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "course_id", name="uq_user_course_progress_user_course"),
    )

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    user: "User" = Relationship(back_populates="course_progress")
    course_id: int = Field(foreign_key="course.id")
    course: Course = Relationship(back_populates="progress")
    current_item_id: int | None = Field(default=None, foreign_key="course_item.id")
    current_item: CourseItem | None = Relationship()
    is_completed: bool = Field(default=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


from src.languages.models import Language
from src.users.models import User
