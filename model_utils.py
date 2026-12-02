"""Shared model utilities for the Crop Disease Detector demo."""
from pathlib import Path
from typing import Any

import torch
from PIL import Image
from torch import nn
from torchvision import models, transforms

IMAGE_SIZE = 224
IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)


def make_model(class_count: int, pretrained: bool = False) -> nn.Module:
    """Create a small transfer-learning classifier with a replaceable class head."""
    weights = models.MobileNet_V3_Small_Weights.DEFAULT if pretrained else None
    model = models.mobilenet_v3_small(weights=weights)

    # Keep the pretrained image features fixed for a fast, small-data demo.
    for parameter in model.features.parameters():
        parameter.requires_grad = False

    feature_count = model.classifier[3].in_features
    model.classifier[3] = nn.Linear(feature_count, class_count)
    return model


def train_transform() -> transforms.Compose:
    return transforms.Compose([
        transforms.RandomResizedCrop(IMAGE_SIZE, scale=(0.85, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(8),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])


def evaluation_transform() -> transforms.Compose:
    return transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(IMAGE_SIZE),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])


def load_checkpoint(checkpoint_path: str | Path, device: torch.device) -> dict[str, Any]:
    checkpoint = torch.load(checkpoint_path, map_location=device, weights_only=False)
    classes = checkpoint["classes"]
    model = make_model(len(classes), pretrained=False)
    model.load_state_dict(checkpoint["model_state"])
    model.to(device)
    model.eval()
    return {
        "model": model,
        "classes": classes,
        "review_threshold": float(checkpoint["review_threshold"]),
        "device": device,
        "transform": evaluation_transform(),
    }


def predict_image(image: Image.Image, bundle: dict[str, Any], top_k: int = 3) -> dict[str, Any]:
    """Return model scores and an empirical review flag; scores are not accuracy."""
    rgb_image = image.convert("RGB")
    tensor = bundle["transform"](rgb_image).unsqueeze(0).to(bundle["device"])
    with torch.inference_mode():
        probabilities = torch.softmax(bundle["model"](tensor), dim=1)[0]

    count = min(top_k, len(bundle["classes"]))
    scores, indices = torch.topk(probabilities, count)
    matches = []
    for score, index in zip(scores.tolist(), indices.tolist()):
        label = bundle["classes"][index]
        crop, separator, condition = label.partition("_")
        matches.append({
            "label": label,
            "crop": crop if separator else "unspecified",
            "condition": condition if separator else label,
            "model_score": round(float(score), 4),
        })

    best = matches[0]
    needs_review = best["model_score"] < bundle["review_threshold"]
    return {
        "status": "uncertain" if needs_review else "prediction",
        "crop": best["crop"],
        "condition": best["condition"],
        "model_score": best["model_score"],
        "score_note": "Raw model score; it is not a probability of correctness.",
        "review_threshold": round(bundle["review_threshold"], 4),
        "needs_expert": needs_review,
        "top_matches": matches,
    }
