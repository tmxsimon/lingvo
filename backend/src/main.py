from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from src.dictionary.router import router as dictionary_router
from src.cards.router import router as cards_router
from src.notes.router import router as notes_router
from src.languages.router import router as languages_router
from src.flippers.router import router as flippers_router
from src.users.router import router as users_router
from src.courses.router import router as courses_router

app = FastAPI()

app.mount("/assets", StaticFiles(directory="src/assets"), name="assets")

routers = [dictionary_router, cards_router, notes_router, languages_router, flippers_router, users_router, courses_router]
for router in routers:
    app.include_router(router)

origins = [
    "http://localhost:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

@app.get("/")
async def index():
    return {"message": "Hello world!"}