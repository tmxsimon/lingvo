from enum import Enum
from sqlmodel import Session, func, select
from src.users.models import User
from src.languages.utils import get_approved_language_permissions
from .models import DictionaryEntry, EntriesGroup

# entries

def _get_group_permissions(session: Session, user: User, group_id: int):
    group = session.get(EntriesGroup, group_id)
    if group is None or group.language_id is None:
        return None, None

    permissions = get_approved_language_permissions(
        session, user.id, group.language_id
    )
    return group, permissions


def get_entries_db(session: Session, user: User, language: int, limit: int = 50, offset: int = 0):
    if get_approved_language_permissions(session, user.id, language) is None:
        return None

    return session.exec(
        select(DictionaryEntry)
        .join(EntriesGroup)
        .where(EntriesGroup.language_id == language)
        .order_by(DictionaryEntry.position.desc())
        .limit(limit)
        .offset(offset)
    ).all()

def get_entries_by_group_db(session: Session, user: User, language: int, group_id: int | None = None, limit: int = 50, offset: int = 0):
    if group_id is None:
        entries = get_entries_db(session, user=user, language=language, limit=limit, offset=offset)
    else:
        group, permissions = _get_group_permissions(session, user, group_id)
        if (
            group is None
            or permissions is None
            or group.language_id != language
        ):
            return None

        entries = session.exec(
            select(DictionaryEntry)
            .join(EntriesGroup)
            .where(EntriesGroup.language_id == language, DictionaryEntry.group_id == group_id)
            .order_by(DictionaryEntry.position.desc())
            .limit(limit)
            .offset(offset)
        ).all() 
        
    return entries

def create_entry_db(
    user: User,
    session: Session,
    content: str,
    translation: str,
    temperature: int,
    group_id: int,
    note: str | None = None,
):
    
    group, permissions = _get_group_permissions(session, user, group_id)
    if group is None or permissions is None or not permissions.can_write:
        return None
    
    max_position = session.exec(select(func.max(DictionaryEntry.position))).first()
    position = (max_position or 0) + 1

    entry = DictionaryEntry(
        content=content,
        translation=translation,
        note=note,
        temperature=temperature,
        user_id=user.id,
        group_id=group_id,
        position=position
    )
    if entry is None:
        return None

    session.add(entry)
    session.commit()
    session.refresh(entry)

    return entry


def delete_entry_db(session: Session, user: User, id: int):
    entry = session.exec(select(DictionaryEntry).where(DictionaryEntry.id == id)).first()
    if entry is None:
        return None
    group, permissions = _get_group_permissions(session, user, entry.group_id)
    if permissions is None or not (
        permissions.can_delete
        or (permissions.can_write and entry.user_id == user.id)
    ):
        return None

    session.delete(entry)
    session.commit()

    return entry

def update_entry_db(
    user: User,
    session: Session,
    id: int,
    content: str | None = None,
    translation: str | None = None,
    note: str | None = None,
    temperature: int | None = None,
    group_id: int | None = None
):
    entry = session.exec(select(DictionaryEntry).where(DictionaryEntry.id == id)).first()
    if entry is None:
        return None

    original_group, permissions = _get_group_permissions(
        session, user, entry.group_id
    )
    if permissions is None or not (
        permissions.can_edit
        or (permissions.can_write and entry.user_id == user.id)
    ):
        return None

    if content is not None:
        entry.content = content
    if translation is not None:
        entry.translation = translation
    if note is not None:
        entry.note = note
    if temperature is not None and 0 <= temperature <= 100:
        entry.temperature = temperature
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
        entry.group_id = group_id

    session.add(entry)
    session.commit()
    session.refresh(entry)

    return entry


class TemperatureActionEnum(str, Enum):
    increase = "increase"
    decrease = "decrease"

def change_temperature_db(
    user: User,
    session: Session,
    id: int,
    action: TemperatureActionEnum,
    step: int,
):
    entry = session.exec(select(DictionaryEntry).where(DictionaryEntry.id == id)).first()
    if entry is None:
        return None

    _, permissions = _get_group_permissions(session, user, entry.group_id)
    if permissions is None or not (
        permissions.can_edit
        or (permissions.can_write and entry.user_id == user.id)
    ):
        return None
    
    changeStep = step

    if action == "increase":
        temperature = min(100, entry.temperature + changeStep)
    elif action == "decrease":
        temperature = max(0, entry.temperature - changeStep)
    else:
        return None

    entry.temperature = temperature

    session.add(entry)
    session.commit()
    session.refresh(entry)

    return entry

def reorder_entries_db(session: Session, user: User, ordered_ids: list[int]):
    entries = session.exec(select(DictionaryEntry).where(DictionaryEntry.id.in_(ordered_ids))).all()
    entry_map = {entry.id: entry for entry in entries}
    if len(ordered_ids) != len(set(ordered_ids)) or len(entries) != len(ordered_ids):
        return None

    group_ids = {entry.group_id for entry in entries}
    if len(group_ids) > 1:
        return None

    if entries:
        _, permissions = _get_group_permissions(session, user, entries[0].group_id)
        if permissions is None or any(
            not permissions.can_edit
            and not (permissions.can_write and entry.user_id == user.id)
            for entry in entries
        ):
            return None

    for index, entry_id in enumerate(ordered_ids):
        if entry_id in entry_map:
            entry_map[entry_id].position = len(ordered_ids) - index
            session.add(entry_map[entry_id])

    session.commit()

    return list(entry_map.values())

# groups

def get_group_db(session: Session, user: User, id: int):
    group = session.exec(select(EntriesGroup).where(EntriesGroup.id == id)).first()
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
        select(EntriesGroup)
        .where(EntriesGroup.language_id == language)
        .order_by(EntriesGroup.position.desc())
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

    max_position = session.exec(select(func.max(EntriesGroup.position))).first()
    position = (max_position or 0) + 1
    
    group = EntriesGroup(language_id=language, name=name, position=position, user_id=user.id)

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
    group = session.exec(select(EntriesGroup).where(EntriesGroup.id == id)).first()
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
        select(DictionaryEntry.id).where(
            DictionaryEntry.group_id == id,
            DictionaryEntry.user_id != user.id,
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
    group = session.exec(select(EntriesGroup).where(EntriesGroup.id == id)).first()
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
    groups = session.exec(select(EntriesGroup).where(EntriesGroup.id.in_(ordered_ids))).all()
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
