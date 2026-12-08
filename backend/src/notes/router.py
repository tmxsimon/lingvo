from fastapi import APIRouter, HTTPException, status
from src.dependencies import SessionDep, UserDep
from .service import (
    get_note_db,
    get_notes_db,
    get_notes_by_group_db,
    create_note_db,
    delete_note_db,
    reorder_notes_db,
    reorder_groups_db,
    update_note_db,
    get_group_db,
    get_groups_db,
    create_group_db,
    delete_group_db,
    update_group_db
)

router = APIRouter(
    prefix="/notes",
    tags=["Notes"],
)

# notes

@router.get("/groups/{group_id}/notes/{note_id}")
async def get_note(group_id: int, note_id: int, user = UserDep, session = SessionDep):
    note = get_note_db(session, user=user, group_id=group_id, note_id=note_id)
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    return note

# @router.get("/")
# async def get_notes(language: int, session = SessionDep):
#     notes = get_notes_db(session, language=language)
#     if notes is None:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="No notes found"
#         )
#     return notes

@router.get("/")
async def get_notes_by_group(language: int,  limit: int = 50, offset: int = 0, group_id: int | None = None, user = UserDep, session = SessionDep):
    notes = get_notes_by_group_db(session, user=user, group_id=group_id, language=language, limit=limit, offset=offset)
    if notes is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No notes found"
        )
    group = get_group_db(session=session, user=user, id=group_id)

    return { "notes": notes, "group": group }

@router.post("/notes")
async def create_note(
    name: str,
    group_id: int,
    user = UserDep,
    session = SessionDep
    ):
    note = create_note_db(
        session = session,
        name=name,
        user=user,
        group_id=group_id
    )
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to create note"
        )
    return note


@router.delete("/notes/{id}")
async def delete_note(id: int, user = UserDep, session = SessionDep):
    note = delete_note_db(session, user, id)
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="note not found"
        )
    return note

@router.put("/notes/reorder")
async def reorder_notes(
    ordered_ids: list[int],
    user = UserDep,
    session = SessionDep
):
    return reorder_notes_db(session, user, ordered_ids)

@router.put("/notes/{id}")
async def update_note(
    id: int,
    content: str | None = None,
    name: str | None = None,
    group_id: int | None = None,
    user = UserDep,
    session = SessionDep
):
    note = update_note_db(
        user=user,
        session = session,
        id=id,
        name=name,
        content=content,
        group_id=group_id
    )
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="note not found"
        )
    return note

# groups

@router.get("/groups")
async def get_groups(language: int, limit: int = 50, offset: int = 0, user = UserDep, session = SessionDep):
    groups = get_groups_db(session, user=user, language=language, limit=limit, offset=offset)
    if groups is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No groups found"
        )
    return groups

@router.get("/groups/{id}")
async def get_group_and_notes(id: int | None = None, user = UserDep, session = SessionDep):
    group = get_group_db(session=session, user=user, id=id)
    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )
    
    entires = sorted(group.notes, key=lambda x: x.position, reverse=True)
    
    return {"group": group, "notes": entires}


@router.post("/groups")
async def create_group(language: int, name: str, user = UserDep, session = SessionDep):
    group = create_group_db(
        language=language,
        name=name,
        user=user,
        session=session
    )
    if group is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to create group"
        )
    return group

@router.delete("/groups/{id}")
async def delete_group(id: int, user = UserDep, session = SessionDep):
    group = delete_group_db(user=user, session=session, id=id)
    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )
    return group

@router.put("/groups/reorder")
async def reorder_groupss(
    ordered_ids: list[int], 
    user = UserDep,
    session = SessionDep
):
    return reorder_groups_db(session, user, ordered_ids)


@router.put("/groups/{id}")
async def update_group(
    id: int,
    language: int | None = None ,
    name: str | None = None,
    user = UserDep,
    session = SessionDep
):
    group = update_group_db(
        user=user,
        session=session,
        id=id,
        language=language,
        name=name,
    )
    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )
    return group