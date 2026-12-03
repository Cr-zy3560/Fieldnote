// js/home.js - Language switcher for index.html (English / Kiswahili)
"use strict";

const HOME_TEXT = {
  en: {
    title: "AI Crop Disease Detector",
    logoText: "Fieldnote - Crop Disease Detector",
    langLabel: "Language:",
    eyebrow: "AI-POWERED Crop Health",
    headlineStart: "Smart Farming.",
    headlineSpan: " Healthier Crops.",
    description:
      "Use artificial intelligence to identify possible crop diseases, understand plant health and get practical guidance to protect your crops.",
    cta: "Check Your Crops",
    imgAlt: "Farmer inspecting crops in a field"
  },
  sw: {
    title: "Kitambuzi cha Magonjwa ya Mazao kwa AI",
    logoText: "Fieldnote - Kitambuzi cha Magonjwa ya Mazao",
    langLabel: "Lugha:",
    eyebrow: "Afya ya Mazao kwa AI",
    headlineStart: "Kilimo Bora.",
    headlineSpan: " Mazao Yenye Afya.",
    description:
      "Tumia akili bandia kutambua magonjwa yanayoweza kuathiri mazao, kuelewa afya ya mimea, na kupata mwongozo wa vitendo kulinda mazao yako.",
    cta: "Kagua Mazao Yako",
    imgAlt: "Mkulima akikagua mazao shambani"
  }
};

const LANG_KEY = "fieldnote.lang";

function applyHomeLanguage(lang) {
  const safeLang = HOME_TEXT[lang] ? lang : "en";
  const t = HOME_TEXT[safeLang];

  document.documentElement.lang = safeLang;
  document.title = t.title;

  const langSelect = document.getElementById("language-select");
  if (langSelect) langSelect.value = safeLang;

  const langLabel = document.querySelector('label[for="language-select"]');
  if (langLabel) langLabel.textContent = t.langLabel;

  const logoSpan = document.querySelector(".header .logo span:not(.logo-icon)");
  if (logoSpan) logoSpan.textContent = t.logoText;

  const eyebrow = document.querySelector(".hero-content .eyebrow");
  if (eyebrow) eyebrow.textContent = t.eyebrow;

  const h1 = document.querySelector(".hero-content h1");
  if (h1) {
    h1.innerHTML = `${t.headlineStart}<span>${t.headlineSpan}</span>`;
  }

  const desc = document.querySelector(".hero-content p");
  if (desc) desc.textContent = t.description;

  const cta = document.querySelector(".hero-buttons a");
  if (cta) cta.textContent = t.cta;

  const heroImg = document.querySelector(".hero-image img");
  if (heroImg) heroImg.alt = t.imgAlt;

  try {
    localStorage.setItem(LANG_KEY, safeLang);
  } catch (err) {
    console.warn("Could not save language preference:", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  let savedLang = "en";
  try {
    savedLang = localStorage.getItem(LANG_KEY) || "en";
  } catch (err) {
    savedLang = "en";
  }

  applyHomeLanguage(savedLang);

  const langSelect = document.getElementById("language-select");
  if (langSelect) {
    langSelect.addEventListener("change", (e) => {
      applyHomeLanguage(e.target.value);
    });
  }
});