"""Train and evaluate a maize-and-bean leaf image classifier.

Expected folders:
 data/train/<crop_condition>/*.jpg
 data/val/<crop_condition>/*.jpg
 data/test/<crop_condition>/*.jpg
"""
import argparse
import copy
import json
import random
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader
from torchvision.datasets import ImageFolder

from model_utils import make_model, train_transform, evaluation_transform


def get_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def probabilities_for(model, loader, device):
    model.eval()
    all_labels, all_probabilities = [], []
    with torch.inference_mode():
        for images, labels in loader:
            logits = model(images.to(device))
            all_probabilities.append(torch.softmax(logits, dim=1).cpu())
            all_labels.append(labels)
    return torch.cat(all_labels), torch.cat(all_probabilities)


def choose_review_threshold(labels, probabilities, target_precision):
    """Choose the lowest validation score threshold meeting the requested precision."""
    scores, predicted = probabilities.max(dim=1)
    correct = predicted.eq(labels)
    candidates = torch.unique(scores, sorted=True)
    for threshold in candidates:
        accepted = scores >= threshold
        if not accepted.any():
            continue
        precision = correct[accepted].float().mean().item()
        if precision >= target_precision:
            return float(threshold.item())
    # No validation cutoff met the target. The API will ask for expert review.
    return 1.01


def summarize(labels, probabilities, classes, review_threshold):
    predicted_scores, predicted = probabilities.max(dim=1)
    matrix = [[0 for _ in classes] for _ in classes]
    for actual, guess in zip(labels.tolist(), predicted.tolist()):
        matrix[actual][guess] += 1

    per_class = {}
    for index, name in enumerate(classes):
        true_positive = matrix[index][index]
        actual_count = sum(matrix[index])
        predicted_count = sum(matrix[row][index] for row in range(len(classes)))
        precision = true_positive / predicted_count if predicted_count else 0.0
        recall = true_positive / actual_count if actual_count else 0.0
        per_class[name] = {
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "support": actual_count,
        }

    accepted = predicted_scores >= review_threshold
    accepted_count = int(accepted.sum().item())
    accepted_accuracy = (
        float(predicted.eq(labels)[accepted].float().mean().item())
        if accepted_count else None
    )
    return {
        "accuracy": round(float(predicted.eq(labels).float().mean().item()), 4),
        "review_threshold": round(review_threshold, 4),
        "test_coverage": round(accepted_count / len(labels), 4),
        "accuracy_when_not_flagged_for_review": (
            round(accepted_accuracy, 4) if accepted_accuracy is not None else None
        ),
        "per_class": per_class,
        "confusion_matrix": matrix,
        "class_order": classes,
        "note": "Metrics are only meaningful when images and labels represent expected field use.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", default="data", help="Folder containing train, val, and test")
    parser.add_argument("--output", default="models/crop_disease_model.pt")
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--learning-rate", type=float, default=0.001)
    parser.add_argument("--target-precision", type=float, default=0.85,
                        help="Validation-set precision target for the review gate; not a guarantee")
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()

    if not 0 < args.target_precision <= 1:
        parser.error("--target-precision must be greater than 0 and at most 1")
    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)

    root = Path(args.data_dir)
    train_data = ImageFolder(root / "train", transform=train_transform())
    val_data = ImageFolder(root / "val", transform=evaluation_transform())
    test_data = ImageFolder(root / "test", transform=evaluation_transform())
    if train_data.class_to_idx != val_data.class_to_idx or train_data.class_to_idx != test_data.class_to_idx:
        raise ValueError("Train, val, and test must contain the same class-named folders.")
    if len(train_data.classes) < 2:
        raise ValueError("Provide at least two labelled classes.")

    loader_args = {"batch_size": args.batch_size, "num_workers": 0}
    train_loader = DataLoader(train_data, shuffle=True, **loader_args)
    val_loader = DataLoader(val_data, shuffle=False, **loader_args)
    test_loader = DataLoader(test_data, shuffle=False, **loader_args)

    device = get_device()
    print(f"Using device: {device}")
    print(f"Classes: {', '.join(train_data.classes)}")
    print("Loading pretrained MobileNetV3 Small weights (internet may be needed on first run).")
    model = make_model(len(train_data.classes), pretrained=True).to(device)
    trainable = [parameter for parameter in model.parameters() if parameter.requires_grad]
    optimizer = torch.optim.AdamW(trainable, lr=args.learning_rate)
    loss_function = nn.CrossEntropyLoss()

    best_accuracy = -1.0
    best_state = None
    for epoch in range(1, args.epochs + 1):
        model.train()
        total_loss, seen = 0.0, 0
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad(set_to_none=True)
            loss = loss_function(model(images), labels)
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * labels.size(0)
            seen += labels.size(0)

        val_labels, val_probabilities = probabilities_for(model, val_loader, device)
        val_accuracy = float(val_probabilities.argmax(dim=1).eq(val_labels).float().mean().item())
        print(f"Epoch {epoch}/{args.epochs} | train loss {total_loss / max(seen, 1):.4f} | val accuracy {val_accuracy:.3f}")
        if val_accuracy > best_accuracy:
            best_accuracy = val_accuracy
            best_state = {key: value.detach().cpu().clone() for key, value in model.state_dict().items()}

    if best_state is None:
        raise RuntimeError("Training did not produce a model checkpoint.")
    model.load_state_dict(best_state)

    val_labels, val_probabilities = probabilities_for(model, val_loader, device)
    threshold = choose_review_threshold(val_labels, val_probabilities, args.target_precision)
    test_labels, test_probabilities = probabilities_for(model, test_loader, device)
    metrics = summarize(test_labels, test_probabilities, train_data.classes, threshold)

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({
        "model_state": best_state,
        "classes": train_data.classes,
        "review_threshold": threshold,
        "image_size": 224,
        "architecture": "mobilenet_v3_small",
    }, output_path)
    metrics_path = output_path.with_name("evaluation_metrics.json")
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Saved model: {output_path}")
    print(f"Saved test metrics: {metrics_path}")
    print(json.dumps(metrics, indent=2))
    if threshold > 1:
        print("No validation threshold met the target precision; predictions will be sent for review.")


if __name__ == "__main__":
    main()
