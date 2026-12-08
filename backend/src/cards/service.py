from random import shuffle
from sqlmodel import Session
from src.users.models import User
from src.dictionary.service import get_entries_db, get_entries_by_group_db

def get_cards_entries_db(
    session: Session,
    user: User,
    language: int,
    group_id: int | None = None
):
    group = None
    if group_id:
        entries = get_entries_by_group_db(session, user=user, language=language, group_id=group_id, limit=None)
        group = entries[0].group if entries else None
    else:
        entries = get_entries_db(session, user=user, language=language, limit=None)

    if entries is None:
        return None

    shuffle(entries)

    return { "entries": entries, "group": group }
