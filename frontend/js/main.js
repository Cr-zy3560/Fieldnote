// =============================================================
// js/main.js - Crop Disease Detector (Maize & Beans, EN + SW)
// =============================================================
"use strict";

(() => {
  const CONFIG = {
    USE_MOCK: true,
    API_URL: "http://localhost:8000/predict",
    MAX_FILE_MB: 5,
    LANG_KEY: "fieldnote.lang"
  };

  const TRANSLATIONS = {
    en: {
      pageTitle: "Crop Disease Detector",
      backLink: "Back",
      langLabel: "Language:",
      sidebarTitle: "Select your crop",
      sidebarDesc: "Choose the crop you want to check.",
      searchPlaceholder: "Search crops, e.g. maize...",
      noCrops: "No matching crops found.",
      crops: {
        Maize: "Maize",
        Beans: "Beans"
      },
      introTitle: "Check Your Crop",
      introDesc:
        "Upload a clear photo of an affected plant to check for possible signs of disease.",
      addPhotoTitle: "Add a crop photo",
      selectedCropPrefix: "Selected crop: ",
      uploadTitle: "Upload your crop photo",
      uploadDesc: "A clear, well-lit photo works best.",
      choosePhoto: "Choose a crop photo",
      removePhoto: "Remove photo",
      checkPhoto: "Check photo",
      assessmentTitle: "Crop assessment",
      startTitle: "Your results will appear here",
      startDesc: "Select a crop and upload a photo to get started.",
      loadingTitle: "Analysing your crop...",
      loadingDesc: "Please wait while we assess your photo.",
      errorTitle: "Assessment unsuccessful",
      errorDesc:
        "Sorry, we couldn't analyse your photo. Please try again with a clearer image.",
      resultsHeading: "Assessment results",
      labelCrop: "Selected crop",
      labelDisease: "Possible disease",
      labelConfidence: "Confidence level",
      labelSymptoms: "Observed symptoms",
      recommendationsTitle: "Recommendations",
      defaultRecommendation: "Recommendations will appear here.",
      disclaimer:
        "Note: An assessment is a suggestion, not a confirmed diagnosis. Consult an agricultural officer if uncertain.",
      invalidFileType: "Please choose an image file (JPG or PNG).",
      fileTooBig: (maxMb) =>
        `That photo is too big. Please choose one under ${maxMb} MB.`,
      darkPhoto: "This photo looks too dark. Try again in daylight.",
      blurryPhoto:
        "This photo looks blurry. Hold steady and move closer to one leaf.",
      confidenceHigh: "High: strong match with typical signs",
      confidenceModerate: "Moderate: possible match, needs verification",
      confidenceLow: "Low: photo or symptoms are not clear enough",
      possibleIssue: "Possible crop issue",
      unclearPrefix: (disease) => `Unclear (possibly ${disease})`,
      unclearSymptoms:
        "The image is too faint or blurry for a clear reading. Try a closer photo in bright daylight.",
      defaultSymptoms: "Symptoms noted on leaf.",
      lowConfidenceTip:
        "Share a clearer leaf photo with a local agricultural officer or agrovet.",
      recheckTip: "Re-check in 3 days with a new photo to see if symptoms spread.",
      disclaimerTip: "Guidance only—not a confirmed diagnosis.",
      samples: {
        Maize: {
          disease: "Northern leaf blight",
          symptoms: "Long, cigar-shaped grey-brown lesions along the leaves.",
          recommendations: [
            "Remove heavily infected leaves and keep them away from healthy plants.",
            "Avoid working in the field when foliage is wet.",
            "Consult a local agricultural extension officer before applying fungicides."
          ]
        },
        Beans: {
          disease: "Angular leaf spot",
          symptoms:
            "Angular brown spots bounded by leaf veins that may turn yellow and drop.",
          recommendations: [
            "Remove severely spotted leaves and avoid walking through wet bean rows.",
            "Rotate with non-legume crops in the next planting cycle.",
            "Seek local agricultural guidance before using treatments."
          ]
        },
        default: {
          disease: "Possible leaf spot / stress",
          symptoms: "Discoloration or spots visible on the sampled leaf.",
          recommendations: [
            "Isolate affected leaves and inspect nearby plants.",
            "Avoid field work while leaves are wet.",
            "Speak with a local agricultural officer for field confirmation."
          ]
        }
      }
    },
    sw: {
      pageTitle: "Kitambuzi cha Magonjwa ya Mazao",
      backLink: "Rudi",
      langLabel: "Lugha:",
      sidebarTitle: "Chagua zao lako",
      sidebarDesc: "Chagua zao unalotaka kukagua.",
      searchPlaceholder: "Tafuta mazao, mfano mahindi...",
      noCrops: "Hakuna zao linalolingana.",
      crops: {
        Maize: "Mahindi",
        Beans: "Maharagwe"
      },
      introTitle: "Kagua Zao Lako",
      introDesc:
        "Pakia picha safi ya mmea ulioathirika ili kukagua dalili zinazoweza kuashiria ugonjwa.",
      addPhotoTitle: "Ongeza picha ya zao",
      selectedCropPrefix: "Zao lililochaguliwa: ",
      uploadTitle: "Pakia picha ya zao lako",
      uploadDesc: "Picha safi yenye mwanga mzuri ni bora zaidi.",
      choosePhoto: "Chagua picha ya zao",
      removePhoto: "Ondoa picha",
      checkPhoto: "Kagua picha",
      assessmentTitle: "Ukaguzi wa zao",
      startTitle: "Matokeo yako yataonekana hapa",
      startDesc: "Chagua zao na upakie picha ili kuanza.",
      loadingTitle: "Inakagua zao lako...",
      loadingDesc: "Tafadhali subiri tunapokagua picha yako.",
      errorTitle: "Ukaguzi haujafanikiwa",
      errorDesc:
        "Samahani, hatukuweza kukagua picha yako. Tafadhali jaribu tena kwa picha iliyo wazi zaidi.",
      resultsHeading: "Matokeo ya ukaguzi",
      labelCrop: "Zao lililochaguliwa",
      labelDisease: "Ugonjwa unaowezekana",
      labelConfidence: "Kiwango cha uhakika",
      labelSymptoms: "Dalili zilizoonekana",
      recommendationsTitle: "Mapendekezo",
      defaultRecommendation: "Mapendekezo yataonekana hapa.",
      disclaimer:
        "Tanbihi: Ukaguzi huu ni pendekezo tu, si uthibitisho wa mwisho wa ugonjwa. Wasiliana na afisa wa kilimo ikiwa huna uhakika.",
      invalidFileType: "Tafadhali chagua faili ya picha (JPG au PNG).",
      fileTooBig: (maxMb) =>
        `Picha hiyo ni kubwa mno. Tafadhali chagua iliyo chini ya MB ${maxMb}.`,
      darkPhoto: "Picha hii ina giza sana. Jaribu tena mchana.",
      blurryPhoto:
        "Picha hii ina ukungu. Shikilia simu imara na usogee karibu na jani moja.",
      confidenceHigh: "Juu: inalingana sana na dalili za kawaida",
      confidenceModerate: "Wastani: huenda ikawa hivyo, inahitaji uthibitisho",
      confidenceLow: "Chini: picha au dalili hazionekani wazi vya kutosha",
      possibleIssue: "Tatizo linaloweza kuwepo kwenye zao",
      unclearPrefix: (disease) => `Haijulikani wazi (huenda ni ${disease})`,
      unclearSymptoms:
        "Picha ni hafifu au ina ukungu mwingi kwa usomaji wa wazi. Jaribu picha iliyo karibu zaidi kwenye mwanga mkali wa mchana.",
      defaultSymptoms: "Dalili zimeonekana kwenye jani.",
      lowConfidenceTip:
        "Mwonyeshe afisa wa kilimo wa eneo lako au muuza pembejeo picha iliyo wazi zaidi.",
      recheckTip:
        "Kagua tena baada ya siku 3 kwa picha mpya ili kuona kama dalili zinaenea.",
      disclaimerTip: "Huu ni mwongozo pekee—si uthibitisho wa mwisho wa ugonjwa.",
      samples: {
        Maize: {
          disease: "Ugonjwa wa ukungu wa majani ya mahindi (Northern leaf blight)",
          symptoms:
            "Madoa marefu ya rangi ya kijivu-kahawia yenye umbo la sigara kwenye majani.",
          recommendations: [
            "Ondoa majani yaliyoathirika zaidi na uyaweke mbali na mimea yenye afya.",
            "Epuka kufanya kazi shambani majani yakiwa na unyevu.",
            "Wasiliana na afisa wa ugani wa kilimo kabla ya kutumia dawa zozote za ukungu."
          ]
        },
        Beans: {
          disease: "Madoa ya pembe ya majani ya maharagwe (Angular leaf spot)",
          symptoms:
            "Madoa ya kahawia yenye pembe yanayozuiliwa na mishipa ya jani ambayo yanaweza kuwa ya manjano na kuanguka.",
          recommendations: [
            "Ondoa majani yenye madoa mengi na epuka kupita katikati ya mistari ya maharagwe yakiwa na unyevu.",
            "Badilisha mazao (crop rotation) na mazao yasiyo ya jamii ya kunde msimu ujao.",
            "Tafuta mwongozo wa mtaalamu wa kilimo kabla ya kutumia matibabu yoyote."
          ]
        },
        default: {
          disease: "Uwezekano wa madoa ya majani au msongo wa mmea",
          symptoms: "Mabadiliko ya rangi au madoa yameonekana kwenye jani.",
          recommendations: [
            "Tenga majani yaliyoathirika na kagua mimea iliyo karibu.",
            "Epuka kufanya kazi shambani majani yakiwa na unyevu.",
            "Zungumza na afisa wa kilimo wa eneo lako kwa uthibitisho shambani."
          ]
        }
      }
    }
  };

  const getEl = (id) => document.getElementById(id);

  const cropList = getEl("crop-list");
  const cropSearch = getEl("crop-search");
  const noCrops = getEl("no-crops");
  const selectedCropText = getEl("selected-crop");
  const uploadArea = getEl("upload-area");
  const uploadPlaceholder = getEl("upload-placeholder");
  const imagePreview = getEl("image-preview");
  const photoInput = getEl("photo-input");
  const removeButton = getEl("remove-photo");
  const checkButton = getEl("check-photo");
  const resultContent = getEl("result-content");
  const loadingMessage = getEl("loading-message");
  const errorMessage = getEl("error-message");
  const assessmentResults = getEl("assessment-results");
  const resultCrop = getEl("result-crop");
  const resultDisease = getEl("result-disease");
  const resultConfidence = getEl("result-confidence");
  const resultSymptoms = getEl("result-symptoms");
  const recommendationList = getEl("recommendation-list");
  const langSelect = getEl("language-select");

  let currentLang = "en";
  let selectedCrop =
    document.querySelector(".crop-card.active")?.dataset.crop || "Maize";
  let selectedFile = null;
  let previewUrl = null;
  let photoIssues = [];
  let lastResultData = null;

  const photoWarning = document.createElement("p");
  photoWarning.style.cssText =
    "background:#FEF3C7;color:#92400E;padding:10px;border-radius:7px;font-size:14px;margin-bottom:15px;";
  photoWarning.hidden = true;
  if (uploadArea) {
    uploadArea.after(photoWarning);
  }

  function getSavedLang() {
    try {
      const saved = localStorage.getItem(CONFIG.LANG_KEY);
      return TRANSLATIONS[saved] ? saved : "en";
    } catch (err) {
      return "en";
    }
  }

  function t() {
    return TRANSLATIONS[currentLang] || TRANSLATIONS.en;
  }

  function formatCropName(cropKey) {
    return t().crops[cropKey] || cropKey;
  }

  function updateSelectedCropLabel() {
    if (selectedCropText) {
      selectedCropText.textContent =
        t().selectedCropPrefix + formatCropName(selectedCrop);
    }
  }

  function updateQualityWarning() {
    photoWarning.textContent = photoIssues.join(" ");
    photoWarning.hidden = photoIssues.length === 0;
  }

  function showState(name) {
    if (resultContent) resultContent.hidden = name !== "start";
    if (loadingMessage) loadingMessage.hidden = name !== "loading";
    if (errorMessage) errorMessage.hidden = name !== "error";
    if (assessmentResults) assessmentResults.hidden = name !== "results";
  }

  function setText(selector, value) {
    const el = document.querySelector(selector);
    if (el && typeof value === "string") {
      el.textContent = value;
    }
  }

  function applyTranslations() {
    const dict = t();
    document.title = dict.pageTitle;

    if (langSelect) {
      langSelect.value = currentLang;
    }
    const langLabel = document.querySelector('label[for="language-select"]');
    if (langLabel) {
      langLabel.textContent = dict.langLabel;
    }

    const backLink = document.querySelector(".header a");
    if (backLink) {
      const icon = backLink.querySelector("i");
      backLink.textContent = "";
      if (icon) backLink.appendChild(icon);
      backLink.append(" " + dict.backLink);
    }

    setText(".crop-sidebar > h2", dict.sidebarTitle);
    setText(".crop-sidebar > p", dict.sidebarDesc);
    if (cropSearch) cropSearch.placeholder = dict.searchPlaceholder;
    if (noCrops) noCrops.textContent = dict.noCrops;

    document.querySelectorAll(".crop-card").forEach((card) => {
      const cropKey = card.dataset.crop;
      const labelSpan = card.querySelector("span");
      if (labelSpan && dict.crops[cropKey]) {
        labelSpan.textContent = dict.crops[cropKey];
      }
    });

    setText(".page-intro h1", dict.introTitle);
    setText(".page-intro p", dict.introDesc);

    const panels = document.querySelectorAll(".checking-grid .panel");
    if (panels[0]) {
      const h2 = panels[0].querySelector("h2");
      if (h2) h2.textContent = dict.addPhotoTitle;
    }

    updateSelectedCropLabel();

    setText("#upload-placeholder h3", dict.uploadTitle);
    setText("#upload-placeholder p", dict.uploadDesc);

    const chooseLabel = document.querySelector('label[for="photo-input"]');
    if (chooseLabel) chooseLabel.textContent = dict.choosePhoto;

    if (removeButton) removeButton.textContent = dict.removePhoto;
    if (checkButton) checkButton.textContent = dict.checkPhoto;

    if (panels[1]) {
      const h2 = panels[1].querySelector("h2");
      if (h2) h2.textContent = dict.assessmentTitle;
    }

    setText("#result-content h3", dict.startTitle);
    setText("#result-content p", dict.startDesc);

    setText("#loading-message h3", dict.loadingTitle);
    setText("#loading-message p", dict.loadingDesc);

    setText("#error-message h3", dict.errorTitle);
    setText("#error-message p", dict.errorDesc);

    setText("#assessment-results > h3", dict.resultsHeading);

    const items = document.querySelectorAll("#assessment-results .result-item");
    if (items[0]?.querySelector("h4")) items[0].querySelector("h4").textContent = dict.labelCrop;
    if (items[1]?.querySelector("h4")) items[1].querySelector("h4").textContent = dict.labelDisease;
    if (items[2]?.querySelector("h4")) items[2].querySelector("h4").textContent = dict.labelConfidence;
    if (items[3]?.querySelector("h4")) items[3].querySelector("h4").textContent = dict.labelSymptoms;

    const recHeading = document.querySelector(".recommendations h3");
    if (recHeading) {
      const icon = recHeading.querySelector("i");
      recHeading.textContent = "";
      if (icon) recHeading.appendChild(icon);
      recHeading.append(" " + dict.recommendationsTitle);
    }

    if (
      recommendationList &&
      (!lastResultData || (assessmentResults && assessmentResults.hidden))
    ) {
      recommendationList.innerHTML = "";
      const li = document.createElement("li");
      li.textContent = dict.defaultRecommendation;
      recommendationList.appendChild(li);
    }

    setText("footer .disclaimer", dict.disclaimer);
  }

  function setLanguage(lang) {
    currentLang = TRANSLATIONS[lang] ? lang : "en";
    document.documentElement.lang = currentLang;

    try {
      localStorage.setItem(CONFIG.LANG_KEY, currentLang);
    } catch (err) {
      console.warn("Could not save language:", err);
    }

    applyTranslations();

    if (photoIssues.length > 0 && previewUrl) {
      checkQuality(previewUrl).then((issues) => {
        photoIssues = issues;
        updateQualityWarning();
      });
    }

    if (lastResultData && assessmentResults && !assessmentResults.hidden) {
      showResults(lastResultData);
    }
  }

  if (langSelect) {
    langSelect.addEventListener("change", (e) => setLanguage(e.target.value));
  }

  window.addEventListener("storage", (e) => {
    if (e.key === CONFIG.LANG_KEY && e.newValue) {
      setLanguage(e.newValue);
    }
  });

  if (cropList) {
    cropList.addEventListener("click", (e) => {
      const card = e.target.closest(".crop-card");
      if (!card) return;

      document
        .querySelectorAll(".crop-card")
        .forEach((c) => c.classList.remove("active"));
      card.classList.add("active");

      selectedCrop = card.dataset.crop || card.textContent.trim();
      updateSelectedCropLabel();
      lastResultData = null;
      showState("start");
    });
  }

  if (cropSearch) {
    cropSearch.addEventListener("input", () => {
      const query = cropSearch.value.trim().toLowerCase();
      let visible = 0;

      document.querySelectorAll(".crop-card").forEach((card) => {
        const rawName = (card.dataset.crop || card.textContent || "").toLowerCase();
        const swName = formatCropName(card.dataset.crop || "").toLowerCase();
        const match = rawName.includes(query) || swName.includes(query);
        card.style.display = match ? "" : "none";
        if (match) visible++;
      });

      if (noCrops) noCrops.hidden = visible > 0;
    });
  }

  if (photoInput) {
    photoInput.addEventListener("change", () => {
      if (photoInput.files && photoInput.files[0]) {
        handlePhoto(photoInput.files[0]);
      }
    });
  }

  if (uploadArea && photoInput) {
    uploadArea.addEventListener("click", (e) => {
      if (e.target === removeButton) return;
      photoInput.click();
    });

    uploadArea.addEventListener("dragover", (e) => {
      e.preventDefault();
      uploadArea.style.borderColor = "#276749";
    });

    uploadArea.addEventListener("dragleave", () => {
      uploadArea.style.borderColor = "";
    });

    uploadArea.addEventListener("drop", (e) => {
      e.preventDefault();
      uploadArea.style.borderColor = "";
      const file = e.dataTransfer?.files?.[0];
      if (file) handlePhoto(file);
    });
  }

  async function handlePhoto(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert(t().invalidFileType);
      return;
    }

    if (file.size > CONFIG.MAX_FILE_MB * 1024 * 1024) {
      alert(t().fileTooBig(CONFIG.MAX_FILE_MB));
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    selectedFile = file;
    previewUrl = URL.createObjectURL(file);

    if (imagePreview) {
      imagePreview.src = previewUrl;
      imagePreview.hidden = false;
    }
    if (uploadPlaceholder) uploadPlaceholder.hidden = true;
    if (checkButton) checkButton.disabled = false;

    lastResultData = null;
    showState("start");

    photoIssues = await checkQuality(previewUrl);
    updateQualityWarning();
  }

  function checkQuality(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 200 / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        const px = ctx.getImageData(0, 0, w, h).data;
        const gray = new Float32Array(w * h);
        let total = 0;

        for (let i = 0; i < w * h; i++) {
          gray[i] =
            0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
          total += gray[i];
        }

        let edges = 0;
        for (let y = 0; y < h - 1; y++) {
          for (let x = 0; x < w - 1; x++) {
            const i = y * w + x;
            edges +=
              Math.abs(gray[i] - gray[i + 1]) +
              Math.abs(gray[i] - gray[i + w]);
          }
        }

        const brightness = total / (w * h);
        const sharpness = edges / (w * h * 2);
        const issues = [];

        if (brightness < 60) issues.push(t().darkPhoto);
        if (sharpness < 3) issues.push(t().blurryPhoto);

        resolve(issues);
      };
      img.onerror = () => resolve([]);
      img.src = url;
    });
  }

  function resetPhoto() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    selectedFile = null;
    photoIssues = [];
    lastResultData = null;

    if (photoInput) photoInput.value = "";
    if (imagePreview) {
      imagePreview.removeAttribute("src");
      imagePreview.hidden = true;
    }
    if (uploadPlaceholder) uploadPlaceholder.hidden = false;
    photoWarning.hidden = true;
    if (checkButton) checkButton.disabled = true;

    showState("start");
  }

  if (removeButton) removeButton.addEventListener("click", resetPhoto);

  async function analysePhoto() {
    if (CONFIG.USE_MOCK) {
      await new Promise((r) => setTimeout(r, 1200));
      const samples = t().samples;
      const chosen = samples[selectedCrop] || samples.default;

      return {
        disease: chosen.disease,
        symptoms: chosen.symptoms,
        recommendations: chosen.recommendations,
        confidence: photoIssues.length ? 0.3 : 0.65
      };
    }

    const formData = new FormData();
    formData.append("image", selectedFile);
    formData.append("crop", selectedCrop);

    const response = await fetch(CONFIG.API_URL, {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      throw new Error("Backend request failed: " + response.status);
    }

    return response.json();
  }

  function confidenceLabel(c) {
    if (c >= 0.75) return t().confidenceHigh;
    if (c >= 0.45) return t().confidenceModerate;
    return t().confidenceLow;
  }

  function showResults(data) {
    lastResultData = data;
    const low = typeof data.confidence === "number" && data.confidence < 0.45;
    const diseaseName = data.disease || t().possibleIssue;

    if (resultCrop) resultCrop.textContent = formatCropName(selectedCrop);
    if (resultDisease) {
      resultDisease.textContent = low
        ? t().unclearPrefix(diseaseName)
        : diseaseName;
    }
    if (resultConfidence) {
      resultConfidence.textContent = confidenceLabel(data.confidence ?? 0.5);
    }
    if (resultSymptoms) {
      resultSymptoms.textContent = low
        ? t().unclearSymptoms
        : data.symptoms || t().defaultSymptoms;
    }

    const tips = Array.isArray(data.recommendations)
      ? [...data.recommendations]
      : [];

    if (low) tips.unshift(t().lowConfidenceTip);
    tips.push(t().recheckTip);
    tips.push(t().disclaimerTip);

    if (recommendationList) {
      recommendationList.innerHTML = "";
      tips.forEach((tip) => {
        const li = document.createElement("li");
        li.textContent = tip;
        recommendationList.appendChild(li);
      });
    }

    showState("results");
  }

  if (checkButton) {
    checkButton.addEventListener("click", async () => {
      if (!selectedFile) return;

      checkButton.disabled = true;
      showState("loading");

      try {
        const res = await analysePhoto();
        showResults(res);
      } catch (err) {
        console.error("Analysis error:", err);
        showState("error");
      } finally {
        checkButton.disabled = false;
      }
    });
  }

  if (checkButton) checkButton.disabled = true;
  setLanguage(getSavedLang());
  showState("start");
})();