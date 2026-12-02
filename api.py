"""FastAPI endpoint used by the HTML/CSS/JavaScript frontend."""
import io
import os
from pathlib import Path

import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

from model_utils import load_checkpoint, predict_image

MODEL_PATH = Path(os.getenv("CROP_MODEL_PATH", "models/crop_disease_model.pt"))
MAX_IMAGE_BYTES = 10 * 1024 * 1024
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
BUNDLE = load_checkpoint(MODEL_PATH, DEVICE) if MODEL_PATH.exists() else None

app = FastAPI(title="Crop Disease Detector API", version="0.1.0")
allowed_origins = os.getenv(
    "CROP_AI_ALLOWED_ORIGINS",
    "http://localhost:5500,http://127.0.0.1:5500",
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"ok": True, "model_loaded": BUNDLE is not None}


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    if BUNDLE is None:
        raise HTTPException(status_code=503, detail="Model is not trained yet. Train it before starting predictions.")
    raw = await image.read(MAX_IMAGE_BYTES + 1)
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large. Choose a smaller photo.")
    if not raw:
        raise HTTPException(status_code=400, detail="No image was uploaded.")

    try:
        with Image.open(io.BytesIO(raw)) as opened:
            opened.verify()
        with Image.open(io.BytesIO(raw)) as opened:
            result = predict_image(opened, BUNDLE)
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="This file could not be read as an image.")

    result["filename"] = image.filename or "uploaded image"
    result["guidance"] = []
    result["guidance_note"] = "Add crop-specific advice reviewed by an agricultural expert before showing treatment guidance."
    return result
