"use strict";

const APP_URL = "https://muhamadroshan07-coder.github.io/C.A.L.V.I.S/";
const MAX_TABS = 5;
const MAX_TOTAL_CHARS = 8000;
const MAX_PER_TAB = 2600;
const $ = (id) => document.getElementById(id);
let pageContexts = [];

function notify(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2800);
}

function allowedPage(url) {
  return /^https?:\/\//i.test(url || "");
}

async function refreshTabs() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const picker = $("tabPicker");
  const prior = picker.value;
  picker.replaceChildren();
  const first = document.createElement("option");
  first.value = "";
  first.textContent = "Choose an open tab…";
  picker.append(first);
  tabs.filter((tab) => Number.isInteger(tab.id) && allowedPage(tab.url)).forEach((tab) => {
    const option = document.createElement("option");
    option.value = String(tab.id);
    option.dataset.origin = new URL(tab.url).origin;
    option.textContent = (tab.title || tab.url || "Untitled tab").slice(0, 110);
    picker.append(option);
  });
  if ([...picker.options].some((option) => option.value === prior)) picker.value = prior;
}

function renderContexts() {
  $("pageState").textContent = pageContexts.length + " / " + MAX_TABS + " tabs";
  $("clearTabs").disabled = pageContexts.length === 0;
  $("sendContext").disabled = pageContexts.length === 0;
  $("pageTitle").textContent = pageContexts.length
    ? pageContexts.length + " selected source" + (pageContexts.length === 1 ? "" : "s")
    : "No pages selected";
  $("pageUrl").textContent = pageContexts.map((page, i) => (i + 1) + ". " + page.title).join(" · ");
  $("preview").textContent = pageContexts.length
    ? pageContexts.map((page, i) => "[" + (i + 1) + "] " + page.title + (page.hasTranscript ? " · transcript" : "") + "\n" + page.text.slice(0, 520)).join("\n\n──────────\n\n")
    : "Your selected page snippets and available YouTube transcript text appear here.";
}

async function readSelectedTab() {
  const tabId = Number($("tabPicker").value);
  if (!Number.isInteger(tabId)) {
    notify("Choose an open page first.");
    return;
  }
  if (pageContexts.length >= MAX_TABS) {
    notify("You can compare up to five pages in one batch.");
    return;
  }

  $("readPage").disabled = true;
  $("pageState").textContent = "Checking permission…";
  try {
    const selectedOption = $("tabPicker").selectedOptions[0];
    const origin = selectedOption && selectedOption.dataset.origin;
    if (!origin) throw new Error("Choose a supported webpage first.");
    // Request the host permission directly from this button gesture, one site at a time.
    const granted = await chrome.permissions.request({ origins: [origin + "/*"] });
    if (!granted) throw new Error("Site access was not granted. No page content was read.");
    const tab = await chrome.tabs.get(tabId);
    if (!tab || !allowedPage(tab.url) || new URL(tab.url).origin !== origin) {
      throw new Error("The selected tab changed. Refresh the tab list and try again.");
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const clean = (value) => String(value || "")
          .replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
        const selectedText = clean(window.getSelection ? window.getSelection().toString() : "");
        const transcript = Array.from(document.querySelectorAll("ytd-transcript-segment-renderer"))
          .map((node) => clean(node.innerText || node.textContent)).filter(Boolean);
        const captions = Array.from(document.querySelectorAll(".ytp-caption-segment"))
          .map((node) => clean(node.textContent)).filter(Boolean);
        const videoText = transcript.length ? transcript.join("\n") : captions.join(" ");
        const bodyText = clean(document.body ? document.body.innerText : "");
        const content = selectedText.length > 40
          ? "USER-SELECTED PAGE TEXT\n" + selectedText
          : videoText.length > 180
            ? "VISIBLE VIDEO TRANSCRIPT / CAPTIONS\n" + videoText
            : bodyText;
        return {
          title: clean(document.title).slice(0, 180),
          url: location.href.slice(0, 1000),
          text: content.slice(0, 8000),
          hasTranscript: !selectedText && videoText.length > 180,
          hasSelection: selectedText.length > 40
        };
      }
    });
    const page = results && results[0] && results[0].result;
    if (!page || !page.text) throw new Error("No readable text found. Open the article or YouTube transcript and try again.");
    if (pageContexts.some((item) => item.url === page.url)) throw new Error("This tab is already in your selected sources.");
    page.text = page.text.slice(0, MAX_PER_TAB);
    const currentSize = pageContexts.reduce((sum, item) => sum + item.text.length, 0);
    page.text = page.text.slice(0, Math.max(0, MAX_TOTAL_CHARS - currentSize));
    if (!page.text) throw new Error("The selected-source text limit has been reached.");
    pageContexts.push(page);
    renderContexts();
    notify(page.hasTranscript ? "YouTube transcript/captions added." : "Page added to selected sources.");
  } catch (error) {
    $("pageState").textContent = pageContexts.length + " / " + MAX_TABS + " tabs";
    notify(error instanceof Error ? error.message : "Could not read this page.");
  } finally {
    $("readPage").disabled = false;
    refreshTabs().catch(() => {});
  }
}

async function openInCalvis() {
  if (!pageContexts.length) return;
  const prompt = $("prompt").value.trim() || "Compare these pages and summarize their important points.";
  const text = pageContexts.map((page, i) =>
    "SOURCE " + (i + 1) + "\nTITLE: " + page.title + "\nURL: " + page.url +
    (page.hasTranscript ? "\nTYPE: visible YouTube transcript/captions" : "") +
    "\nCONTENT:\n" + page.text
  ).join("\n\n==============================\n\n").slice(0, MAX_TOTAL_CHARS + 2500);
  const payload = {
    title: pageContexts.length + " selected browser sources",
    url: pageContexts.map((page) => page.url).join("\n"),
    text,
    prompt,
    mode: $("mode").value
  };
  const hash = "#calvis-context=" + encodeURIComponent(JSON.stringify(payload));
  try {
    await chrome.tabs.create({ url: APP_URL + hash });
    notify("Sources opened in C.A.L.V.I.S. Review them before sending.");
  } catch {
    notify("Could not open the C.A.L.V.I.S. workspace.");
  }
}

$("readPage").addEventListener("click", readSelectedTab);
$("clearTabs").addEventListener("click", () => { pageContexts = []; renderContexts(); });
$("sendContext").addEventListener("click", openInCalvis);
chrome.tabs.onActivated.addListener(() => refreshTabs().catch(() => {}));
chrome.tabs.onUpdated.addListener(() => refreshTabs().catch(() => {}));
refreshTabs().catch(() => {});
renderContexts();