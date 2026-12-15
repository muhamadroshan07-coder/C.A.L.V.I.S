"use strict";

const APP_URL = "https://muhamadroshan07-coder.github.io/C.A.L.V.I.S/";
const $ = (id) => document.getElementById(id);
let pageContext = null;

function notify(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2600);
}

async function readCurrentTab() {
  $("readPage").disabled = true;
  $("pageState").textContent = "Reading…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !Number.isInteger(tab.id) || !tab.url || /^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url)) {
      throw new Error("This browser page does not allow extension access.");
    }
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const clean = (value) => String(value || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
        const transcript = Array.from(document.querySelectorAll("ytd-transcript-segment-renderer"))
          .map((node) => clean(node.innerText || node.textContent))
          .filter(Boolean);
        const captions = Array.from(document.querySelectorAll(".ytp-caption-segment"))
          .map((node) => clean(node.textContent))
          .filter(Boolean);
        const videoText = transcript.length ? transcript.join("\n") : captions.join(" ");
        const bodyText = clean(document.body ? document.body.innerText : "");
        const content = videoText.length > 180 ? "VISIBLE VIDEO TRANSCRIPT / CAPTIONS\n" + videoText : bodyText;
        return {
          title: clean(document.title).slice(0, 180),
          url: location.href.slice(0, 1000),
          text: content.slice(0, 8000),
          hasTranscript: videoText.length > 180
        };
      }
    });
    pageContext = results && results[0] && results[0].result;
    if (!pageContext || !pageContext.text) throw new Error("No readable page text was found. Open the page content or a YouTube transcript and try again.");
    $("pageTitle").textContent = pageContext.title || "Current page";
    $("pageUrl").textContent = pageContext.url;
    $("preview").textContent = pageContext.text.slice(0, 1800) + (pageContext.text.length > 1800 ? "\n\n… preview shortened; more text will be imported." : "");
    $("pageState").textContent = pageContext.hasTranscript ? "Transcript found" : "Page read";
    $("sendContext").disabled = false;
    notify(pageContext.hasTranscript ? "Visible video transcript captured." : "Current tab text captured.");
  } catch (error) {
    pageContext = null;
    $("pageState").textContent = "Could not read";
    $("sendContext").disabled = true;
    notify(error instanceof Error ? error.message : "Could not read this page.");
  } finally {
    $("readPage").disabled = false;
  }
}

async function openInCalvis() {
  if (!pageContext) return;
  const prompt = $("prompt").value.trim() || "Summarize this page and explain its important points.";
  const payload = {
    title: pageContext.title,
    url: pageContext.url,
    text: pageContext.text,
    prompt,
    mode: $("mode").value
  };
  const hash = "#calvis-context=" + encodeURIComponent(JSON.stringify(payload));
  try {
    await chrome.tabs.create({ url: APP_URL + hash });
    notify("Context opened in C.A.L.V.I.S. Review it before sending.");
  } catch {
    notify("Could not open the C.A.L.V.I.S. workspace.");
  }
}

$("readPage").addEventListener("click", readCurrentTab);
$("sendContext").addEventListener("click", openInCalvis);