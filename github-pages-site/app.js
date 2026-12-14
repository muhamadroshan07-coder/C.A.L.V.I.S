(() => {
  "use strict";
  const API = "https://uvggaaxpqispqfcwukmr.supabase.co/functions/v1/calvis-ai";
  const KEY = "calvis_guest_chats_v1";
  const $ = (id) => document.getElementById(id);
  let chats = readChats();
  let activeId = null;
  let fileText = null;
  let busy = false;
  let toastTimer = 0;

  function readChats() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(value) ? value.slice(0, 20) : [];
    } catch { return []; }
  }
  function active() { return chats.find((chat) => chat.id === activeId) || null; }
  function makeId() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); }
  function save() {
    chats = chats.slice(0, 20).map((chat) => Object.assign({}, chat, {messages:(chat.messages || []).slice(-40)}));
    try { localStorage.setItem(KEY, JSON.stringify(chats)); }
    catch { toast("Browser storage is full. Export or clear older chats."); }
    renderHistory();
  }
  function timeLabel(value) { return new Date(value || Date.now()).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}); }
  function toast(text) {
    $("toast").textContent = text;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2400);
  }
  function newChat() {
    activeId = null;
    fileText = null;
    $("fileChip").hidden = true;
    $("input").value = "";
    $("input").style.height = "auto";
    $("welcome").hidden = false;
    $("chat").hidden = true;
    $("messages").replaceChildren();
    $("typing").hidden = true;
    $("pageTitle").textContent = "Assistant";
    renderHistory();
    $("input").focus();
    closeMenuMobile();
  }
  function ensureChat() {
    let chat = active();
    if (!chat) {
      chat = {id:makeId(),title:"New conversation",updated:Date.now(),messages:[]};
      chats.unshift(chat);
      activeId = chat.id;
    }
    return chat;
  }
  function renderHistory() {
    const root = $("history");
    root.replaceChildren();
    const list = chats.filter((chat) => chat.messages && chat.messages.length).slice(0, 15);
    if (!list.length) {
      const empty = document.createElement("div");
      empty.className = "empty-history";
      empty.textContent = "Your recent conversations will appear here.";
      root.append(empty);
      return;
    }
    list.forEach((chat) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = chat.id === activeId ? "active" : "";
      button.textContent = chat.title || "Conversation";
      button.addEventListener("click", () => openChat(chat.id));
      root.append(button);
    });
  }
  function openChat(id) {
    activeId = id;
    fileText = null;
    $("fileChip").hidden = true;
    $("welcome").hidden = true;
    $("chat").hidden = false;
    renderMessages();
    closeMenuMobile();
  }
  function renderMessages() {
    const chat = active();
    $("messages").replaceChildren();
    if (!chat) return;
    $("pageTitle").textContent = chat.title || "Conversation";
    (chat.messages || []).forEach((message) => drawMessage(message, false));
    $("messages").scrollTop = $("messages").scrollHeight;
    renderHistory();
  }
  function drawMessage(message, scroll) {
    const row = document.createElement("article");
    row.className = "message " + (message.role === "user" ? "user" : "assistant");
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = message.role === "user" ? "Y" : "C";
    const main = document.createElement("div");
    main.className = "message-main";
    const meta = document.createElement("div");
    meta.className = "message-meta";
    const name = document.createElement("b");
    name.textContent = message.role === "user" ? "You" : "C.A.L.V.I.S.";
    const time = document.createElement("span");
    time.textContent = timeLabel(message.at);
    meta.append(name, time);
    const body = document.createElement("div");
    body.className = "message-body";
    body.textContent = message.text || "";
    main.append(meta, body);
    if (message.role === "assistant") {
      const copy = document.createElement("button");
      copy.className = "copy";
      copy.type = "button";
      copy.textContent = "Copy";
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(message.text || ""); toast("Copied to clipboard"); }
        catch { toast("Clipboard is unavailable in this browser."); }
      });
      main.append(copy);
    }
    row.append(avatar, main);
    $("messages").append(row);
    if (scroll) $("messages").scrollTop = $("messages").scrollHeight;
  }
  function setBusy(value) {
    busy = value;
    $("send").disabled = value;
    $("input").disabled = value;
    $("typing").hidden = !value;
    $("messages").scrollTop = $("messages").scrollHeight;
    $("send").textContent = value ? "…" : "↑";
  }
  async function checkStatus() {
    try {
      const response = await fetch(API, {method:"GET",cache:"no-store"});
      const result = await response.json();
      if (!response.ok || result.ok !== true || result.providerConfigured !== true) throw new Error("not ready");
      $("status").classList.add("online");
      $("status").classList.remove("offline");
      $("status").lastElementChild.textContent = "Free AI connected";
    } catch {
      $("status").classList.remove("online");
      $("status").classList.add("offline");
      $("status").lastElementChild.textContent = "AI unavailable";
    }
  }
  async function callAI(chat) {
    const payload = {
      mode:$("mode").value,
      messages:(chat.messages || []).slice(-10).map((item) => ({role:item.role,content:item.text})),
    };
    const response = await fetch(API, {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(payload),
      cache:"no-store",
    });
    let result = {};
    try { result = await response.json(); }
    catch { throw new Error("The AI gateway returned an unreadable response."); }
    if (!response.ok) throw new Error(result.error || "The AI service is unavailable.");
    if (typeof result.answer !== "string" || !result.answer.trim()) throw new Error("C.A.L.V.I.S. returned an empty answer.");
    return result.answer.trim();
  }
  async function send(prefill) {
    if (busy) return;
    const typed = (typeof prefill === "string" ? prefill : $("input").value).trim();
    if (!typed && !fileText) return;
    let content = typed;
    if (fileText) content += (content ? "\n\n" : "") + "Attached file: " + fileText.name + "\n\n" + fileText.text;
    if (!content.trim()) return;
    const chat = ensureChat();
    const user = {id:makeId(),role:"user",text:content,at:Date.now()};
    chat.messages.push(user);
    if (chat.title === "New conversation") chat.title = (typed || "Attached file").slice(0, 44);
    chat.updated = Date.now();
    $("input").value = "";
    $("input").style.height = "auto";
    fileText = null;
    $("fileChip").hidden = true;
    $("welcome").hidden = true;
    $("chat").hidden = false;
    $("pageTitle").textContent = chat.title;
    drawMessage(user, true);
    save();
    setBusy(true);
    try {
      const answer = await callAI(chat);
      const assistant = {id:makeId(),role:"assistant",text:answer,at:Date.now()};
      chat.messages.push(assistant);
      chat.updated = Date.now();
      drawMessage(assistant, true);
      save();
    } catch (error) {
      const message = {id:makeId(),role:"assistant",text:error instanceof Error ? error.message : "Something went wrong. Please try again.",at:Date.now()};
      chat.messages.push(message);
      drawMessage(message, true);
      save();
    } finally {
      setBusy(false);
      $("input").focus();
    }
  }
  function attach(file) {
    if (!file) return;
    if (!/\.(txt|md|csv|json|js|ts|py|html|css|sql|log)$/i.test(file.name)) {
      toast("Attach text, code, CSV or JSON files in this version.");
      return;
    }
    if (file.size > 500000) {
      toast("Keep attachments below 500 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      fileText = {name:file.name,text:String(reader.result || "").slice(0, 14000)};
      $("fileChip").replaceChildren();
      const label = document.createElement("span");
      label.textContent = "▤ " + file.name;
      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.type = "button";
      remove.addEventListener("click", () => {fileText=null;$("fileChip").hidden=true;});
      $("fileChip").append(label, remove);
      $("fileChip").hidden = false;
    };
    reader.onerror = () => toast("Could not read this file.");
    reader.readAsText(file);
  }
  function exportChat() {
    const chat = active();
    if (!chat || !chat.messages.length) {toast("There is no conversation to export yet.");return;}
    const text = chat.messages.map((item) => (item.role === "user" ? "You" : "C.A.L.V.I.S.") + "\n" + item.text).join("\n\n---\n\n");
    const url = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "calvis-conversation.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast("Conversation exported");
  }
  function clearHistory() {
    if (!chats.length || !confirm("Clear all conversations saved in this browser?")) return;
    chats = [];
    activeId = null;
    try {localStorage.removeItem(KEY);} catch {}
    newChat();
    toast("Local history cleared");
  }
  function closeMenuMobile() {
    if (window.matchMedia("(max-width:650px)").matches) $("sidebar").classList.remove("open");
  }
  $("newChat").addEventListener("click", newChat);
  $("clearHistory").addEventListener("click", clearHistory);
  $("send").addEventListener("click", () => send());
  $("input").addEventListener("input", () => {
    $("input").style.height = "auto";
    $("input").style.height = Math.min($("input").scrollHeight, 140) + "px";
  });
  $("input").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {event.preventDefault();send();}
  });
  $("attach").addEventListener("click", () => $("file").click());
  $("file").addEventListener("change", (event) => {attach(event.target.files && event.target.files[0]);event.target.value="";});
  $("export").addEventListener("click", exportChat);
  $("openMenu").addEventListener("click", () => $("sidebar").classList.add("open"));
  $("closeMenu").addEventListener("click", closeMenuMobile);
  document.querySelectorAll("[data-prompt]").forEach((button) => button.addEventListener("click", () => send(button.getAttribute("data-prompt") || "")));
  window.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {event.preventDefault();newChat();}
    if (event.key === "Escape") closeMenuMobile();
  });
  renderHistory();
  newChat();
  checkStatus();
})();
