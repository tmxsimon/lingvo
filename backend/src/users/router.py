from fastapi import APIRouter, Depends, Form, HTTPException, status, UploadFile
from src.dependencies import SessionDep, UserDep
from .service import (
    create_access_token,
    authenticate_user,
    get_current_user,
    get_user_db,
    get_users_db,
    create_user_db,
    delete_user_db,
    update_user_db,
    search_friend_db,
    get_user_friends_db,
    add_user_friend_db,
    approve_user_friend_db,
    remove_user_friend_db,
)
from .models import User, UserRead

router = APIRouter(
    prefix="/users",
    tags=["Users"],
)

@router.post("/token")
async def login_for_access_token(
    username: str = Form(...),
    password: str = Form(...),
    session = SessionDep
):
    user = authenticate_user(session, username, password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserRead)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/{id}", response_model=UserRead)
async def get_user(id: int, current_user: User = UserDep, session = SessionDep):
    user = get_user_db(session=session, id=id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return user

@router.get("/", response_model=list[UserRead])
async def get_users(current_user: User = UserDep, session = SessionDep):
    users = get_users_db(session)

    if users is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No users found",
        )
    return users

@router.post("/", response_model=UserRead)
async def create_user(
    username: str = Form(...),
    password: str = Form(...),
    image: UploadFile | None = None,
    session = SessionDep
):
    user = create_user_db(
        session=session,
        username=username,
        password=password,
        image=image
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User not created"
        )
    
    return user

@router.delete("/{id}", response_model=UserRead)
async def delete_user(id: int, current_user: User = UserDep, session = SessionDep):
    if id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot delete another user")

    user = delete_user_db(session, id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return user


@router.put("/{id}", response_model=UserRead)
async def update_user(
    id: int,
    username: str = Form(...),
    password: str = Form(default=""),
    image: UploadFile | None = None,
    current_user: User = UserDep,
    session = SessionDep
):
    if id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot update another user")

    user = update_user_db(
        session=session,
        id=id,
        username=username,
        password=password,
        image=image
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user

# friends

@router.get("/friends/search", response_model=list[UserRead])
async def search_friend(username: str, current_user: User = UserDep, session = SessionDep):
    friends = search_friend_db(session=session, username=username)
    return friends

@router.get("/{user_id}/friends")
async def get_user_friends(user_id: int, current_user: User = UserDep, session = SessionDep):
    if user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot view another user's friends")

    friends = get_user_friends_db(session=session, user_id=user_id)

    if friends is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No friends found",
        )
    
    return friends

@router.post("/{user_id}/friends/{friend_id}")
async def add_user_friend(user_id: int, friend_id: int, current_user: User = UserDep, session = SessionDep):
    if user_id != current_user.id or friend_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid friend request")

    friend = add_user_friend_db(session=session, user_id=user_id, friend_id=friend_id)

    if friend is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Friend not added",
        )
    
    return friend

@router.put("/{user_id}/friends/{friend_id}/approve")
async def approve_user_friend(user_id: int, friend_id: int, current_user: User = UserDep, session = SessionDep):
    if user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot approve a request for another user")

    friend = approve_user_friend_db(session=session, user_id=user_id, friend_id=friend_id)

    if friend is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Friend not approved",
        )
    
    return friend

@router.delete("/{user_id}/friends/{friend_id}")
async def remove_user_friend(user_id: int, friend_id: int, current_user: User = UserDep, session = SessionDep):
    if user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot remove another user's friend")

    friend = remove_user_friend_db(session=session, user_id=user_id, friend_id=friend_id)

    if friend is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Friend not removed",
        )
    
    return friend