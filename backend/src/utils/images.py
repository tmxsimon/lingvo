import os
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile

MAX_IMAGE_SIZE = 5 * 1024 * 1024
IMAGE_SIGNATURES = {
    ".jpg": lambda data: data.startswith(b"\xff\xd8\xff"),
    ".jpeg": lambda data: data.startswith(b"\xff\xd8\xff"),
    ".png": lambda data: data.startswith(b"\x89PNG\r\n\x1a\n"),
    ".gif": lambda data: data.startswith((b"GIF87a", b"GIF89a")),
    ".webp": lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP",
}

def add_image(image: UploadFile, uploads_url: str):
    ext = Path(image.filename or "").suffix.lower()
    signature_check = IMAGE_SIGNATURES.get(ext)
    if signature_check is None:
        raise HTTPException(status_code=400, detail="Unsupported image format")

    content = image.file.read(MAX_IMAGE_SIZE + 1)
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=413, detail="Image is too large")
    if not signature_check(content):
        raise HTTPException(status_code=400, detail="Invalid image content")

    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(uploads_url, filename)
    uploads_root = (Path("src") / uploads_url).resolve()
    uploads_root.mkdir(parents=True, exist_ok=True)
    full_path = uploads_root / filename

    with open(full_path, "wb") as buffer:
        buffer.write(content)
    
    return filepath

def remove_image(image_url: str, default_image_url: str):
    if not image_url or image_url == default_image_url:
        return

    assets_root = Path("src").resolve()
    full_path = (assets_root / image_url).resolve()
    if full_path.is_relative_to(assets_root) and full_path.is_file():
        os.remove(full_path)


def replace_image(
    old_image_url: str,
    new_image: UploadFile,
    default_image_url: str,
    uploads_url: str
):
    filepath = add_image(new_image, uploads_url)
    remove_image(old_image_url, default_image_url)
    return filepath