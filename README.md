# Crop Disease Detector AI

A hackathon starter program for a single image-classification model covering maize and beans. It trains a compact MobileNetV3 Small classifier by transfer learning, measures it on a held-out test set, creates a validation-based review threshold, and exposes predictions through a small FastAPI endpoint for the HTML frontend.

This folder contains the program only. It does not contain a trained model or crop photos. The team must provide correctly labelled, licensed images before training. Results from a small or synthetic image set are a demo only; they are not proof of field accuracy.

## What the AI does

One image classifier predicts a combined crop-and-condition label, for example `maize_common_rust` or `bean_anthracnose`. A second AI model is not required for this prototype. Disease guidance should be a separate set of short, reviewed messages maintained by the team, not invented by the classifier.

The starter class names are:

- `maize_healthy`
- `maize_common_rust`
- `maize_gray_leaf_spot`
- `bean_healthy`
- `bean_rust`
- `bean_anthracnose`

These are suggested demo classes, not a complete list of diseases. KALRO sources list common maize diseases including common rust and grey leaf spot. Kenya's common dry bean extension manual discusses bean rust and anthracnose. Confirm labels and advice with a local agricultural expert before presenting them as farmer guidance.

References:
- [KALRO Annual Report 2024](https://kalroerepository.kalro.org/server/api/core/bitstreams/1b5536ad-8fcc-47c8-9759-7f716cc5414b/content)
- [Kenya Common Dry Beans Extension Manual](https://statistics.kilimo.go.ke/files/bookpage/KENYA_Common-Dry-Bens-EXTENSION_MANUAL.pdf)

## 1. Prepare the image dataset

Create this folder structure. Every class folder must exist in `train`, `val`, and `test` and use exactly the same name:

```text
data/
  train/
    maize_healthy/
    maize_common_rust/
    maize_gray_leaf_spot/
    bean_healthy/
    bean_rust/
    bean_anthracnose/
  val/
    ...same class folders...
  test/
    ...same class folders...
```

Place labelled JPG, PNG, or other Pillow-readable images in each class folder. Keep images of the same leaf, plant, or burst of near-identical photos in only one split; otherwise the test result can look better than real performance. Include photos with varied lighting, backgrounds, plant ages, and devices. Remove ambiguous or wrongly labelled examples. Make sure you have permission to use the images.

More balanced, varied, correctly labelled photos are better than many near-duplicates. If the team cannot collect enough trustworthy examples for both crops, reduce the number of disease classes rather than presenting weak predictions as reliable.

## 2. Install dependencies

Use Python 3.10 or newer. In a terminal opened in this folder:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PyTorch installation fails on a particular computer, use the official [PyTorch installation selector](https://pytorch.org/get-started/locally/) to choose the matching CPU or GPU build of `torch` and `torchvision`, then install the remaining packages from `requirements.txt`. The pretrained MobileNet weights may download the first time training runs.

## 3. Train and evaluate

```powershell
python train.py --data-dir data --epochs 10 --output models/crop_disease_model.pt
```

The script selects the best epoch using the validation set, chooses a review threshold on that validation set, then evaluates once on the separate test set. It writes:

- `models/crop_disease_model.pt` — model weights, class order, and review threshold
- `models/evaluation_metrics.json` — overall accuracy, per-class precision/recall, confusion matrix, and how many test predictions would pass the review gate

The review threshold is a practical reject rule based on the validation set. It does not calibrate the score into a true probability and does not guarantee the same precision on future farm photos. If the saved threshold is `1.01`, the validation set did not meet the requested precision target; the API will return `uncertain` for all photos. Do not lower it just to make the demo appear more confident.

## 4. Start the API

After a model checkpoint exists:

```powershell
python -m uvicorn api:app --reload --host 127.0.0.1 --port 8000
```

Check `http://127.0.0.1:8000/health`. It should report `"model_loaded": true`.

The API accepts a multipart POST to `/predict` with the image field named `image`. Example JavaScript:

```js
const body = new FormData();
body.append("image", selectedFile);
const response = await fetch("http://127.0.0.1:8000/predict", {
  method: "POST",
  body
});
const result = await response.json();
```

Do not manually set the multipart `Content-Type` header in the browser; `fetch` adds the required boundary.

Example API response:

```json
{
  "status": "prediction",
  "crop": "maize",
  "condition": "common_rust",
  "model_score": 0.82,
  "score_note": "Raw model score; it is not a probability of correctness.",
  "needs_expert": false,
  "top_matches": [],
  "guidance": []
}
```

The API's `model_score` is the neural network's raw softmax score, not a verified chance of being correct. Show it as a model score or omit it. Use the `status` and `needs_expert` fields to drive the uncertain-result UI. Add only crop-specific guidance reviewed by the team's agriculture contact; this API intentionally does not fabricate treatment instructions.

Serve the frontend over local HTTP (for example, `python -m http.server 5500` from the folder containing the HTML file) so the browser can call the API. The API allows localhost port 5500 by default. For another port, set `CROP_AI_ALLOWED_ORIGINS` to the frontend's exact origin.

## Limitations to tell the judges

- No dataset or trained weights are included.
- The model predicts only the class labels represented by its training folders.
- A photo classifier may be confidently wrong, especially on unfamiliar crops, pests, nutrient problems, mixed symptoms, or field conditions unlike the dataset.
- The validation review threshold reduces some low-score predictions but is not a perfect unknown-disease detector.
- The demo should say “possible match,” route uncertain cases to local experts, and never automatically prescribe pesticides or make claims of proven yield savings.

The model uses transfer learning from a pretrained MobileNetV3 Small image classifier, following the general approach in [PyTorch's official transfer-learning tutorial](https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial).
