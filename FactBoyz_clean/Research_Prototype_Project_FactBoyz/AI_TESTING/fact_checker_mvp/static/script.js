/* VeriChat PH – front end only.
 * Uses the existing Flask routes unchanged: /chat, /load_video, /sources, /add_source.
 * Everything shown on a response card comes from the /chat JSON (verdict, NLI label and
 * confidence, translation, PCO passages, video passages, timings) or is measured in the browser.
 */

// ---------------------------------------------------------------- interface text (EN / TL / CEB)
const I18N = {
  en: {
    subtitle: "Checks claims against official PCO releases",
    reset: "Reset Chat",
    tab_mix: "Code-Switched Mix", tab_sona: "SONA & Programs", tab_cebu: "Cebu & ASEAN 2026", tab_icc: "ICC & Duterte",
    contextTitle: "Video & PCO sources", videoHeading: "Video", videoPlaceholder: "Paste a YouTube link…",
    loadVideo: "Load video", noVideo: "No video loaded.", openYouTube: "Open the video on YouTube ↗",
    sourcesHeading: "PCO sources", sourcesHint: "Verdicts use only these Presidential Communications Office articles.",
    sourcePlaceholder: "Paste a pco.gov.ph article link…", addSource: "Add PCO source",
    welcome: "Pick an example above or type a claim. I check it only against official PCO releases and show the evidence.",
    placeholder: "Type a claim or question in English, Tagalog, Bisaya or a mix…",
    hint: "Verdicts are grounded only in PCO sources.", verify: "Verify Claim", checking: "Checking…",
    step1: "Detecting language mix & code-switching", step2: "Translating to English for verification",
    step3: "Searching PCO sources (TF-IDF)", step4: "Running NLI & preparing the explanation",
    stepSkipped: "not needed (English)", detecting: "Detecting…",
    "verdict.SUPPORTED": "Supported", "verdict.CONTRADICTED": "Contradicted", "verdict.INSUFFICIENT EVIDENCE": "Insufficient Evidence",
    confidence: "Confidence", noScore: "Answered from PCO · no NLI score", detected: "Detected", evidence: "Evidence", response: "Response",
    evidenceLang: "English (PCO)", evaluatedClaim: "Evaluated claim", evaluatedQuestion: "Evaluated question",
    originalInput: "Original input", normalized: "Normalized for verification (EN)",
    keyTerms: "Key terms found in the PCO sources", explanation: "Explanation",
    sources: "Sources ({n})", fromVideo: "From the video (context)", tier: "Tier 1 · Official govt (PCO)",
    date: "Date", openSource: "Open source ↗", jumpVideo: "Jump to this moment ↗", noDate: "no date shown",
    "stance.ENTAILMENT": "Entails", "stance.CONTRADICTION": "Contradicts", "stance.NEUTRAL": "Neutral",
    "stance.ANSWER": "Answer", "stance.RELATED": "Related",
    "stance.SUPPORTED": "Entails", "stance.CONTRADICTED": "Contradicts", "stance.INSUFFICIENT EVIDENCE": "Neutral",
    fb_helpful: "Helpful & Clear", fb_mismatch: "Evidence Doesn't Match", fb_translation: "Translation/Language Issue",
    copySummary: "Copy Summary", summaryCopied: "Summary copied", feedbackSaved: "Feedback saved to the session log",
    logTitle: "Session log", copy: "Copy", download: "Download .json", close: "Close", logCopied: "Log copied",
    ended: "Chat ended. Click Reset Chat to start again.", errorPrefix: "Error",
    translationFailed: "The translation model could not load, so the original text was checked.",
    summaryClaim: "Claim", summaryVerdict: "Verdict", summarySource: "Top source",
  },
  tl: {
    subtitle: "Sinusuri ang mga pahayag gamit ang opisyal na ulat ng PCO",
    reset: "I-reset ang Chat",
    tab_mix: "Halo-halong Wika", tab_sona: "SONA at mga Programa", tab_cebu: "Cebu at ASEAN 2026", tab_icc: "ICC at Duterte",
    contextTitle: "Video at mga source ng PCO", videoHeading: "Video", videoPlaceholder: "I-paste ang YouTube link…",
    loadVideo: "I-load ang video", noVideo: "Walang naka-load na video.", openYouTube: "Buksan ang video sa YouTube ↗",
    sourcesHeading: "Mga source ng PCO", sourcesHint: "Ang hatol ay batay lamang sa mga artikulong ito ng Presidential Communications Office.",
    sourcePlaceholder: "I-paste ang link ng artikulo sa pco.gov.ph…", addSource: "Idagdag ang source",
    welcome: "Pumili ng halimbawa sa itaas o mag-type ng pahayag. Sinusuri ko ito gamit lamang ang opisyal na ulat ng PCO at ipinapakita ang ebidensya.",
    placeholder: "Mag-type ng pahayag o tanong sa English, Tagalog, Bisaya o halo…",
    hint: "Ang hatol ay batay lamang sa mga source ng PCO.", verify: "Suriin", checking: "Sinusuri…",
    step1: "Tinutukoy ang wika at code-switching", step2: "Isinasalin sa English para sa pagsusuri",
    step3: "Hinahanap sa mga source ng PCO (TF-IDF)", step4: "Pinapatakbo ang NLI at inihahanda ang paliwanag",
    stepSkipped: "hindi kailangan (English)", detecting: "Tinutukoy…",
    "verdict.SUPPORTED": "Sinusuportahan", "verdict.CONTRADICTED": "Sinasalungat", "verdict.INSUFFICIENT EVIDENCE": "Kulang ang Ebidensya",
    confidence: "Kumpiyansa", noScore: "Sinagot mula sa PCO · walang NLI score", detected: "Natukoy", evidence: "Ebidensya", response: "Tugon",
    evidenceLang: "English (PCO)", evaluatedClaim: "Sinuring pahayag", evaluatedQuestion: "Sinuring tanong",
    originalInput: "Orihinal na input", normalized: "Isinalin para sa pagsusuri (EN)",
    keyTerms: "Mga susing salita na nakita sa PCO", explanation: "Paliwanag",
    sources: "Mga source ({n})", fromVideo: "Mula sa video (konteksto)", tier: "Tier 1 · Opisyal na gobyerno (PCO)",
    date: "Petsa", openSource: "Buksan ang source ↗", jumpVideo: "Pumunta sa bahaging ito ↗", noDate: "walang petsa",
    "stance.ENTAILMENT": "Sumusuporta", "stance.CONTRADICTION": "Sumasalungat", "stance.NEUTRAL": "Neutral",
    "stance.ANSWER": "Sagot", "stance.RELATED": "Kaugnay",
    "stance.SUPPORTED": "Sumusuporta", "stance.CONTRADICTED": "Sumasalungat", "stance.INSUFFICIENT EVIDENCE": "Neutral",
    fb_helpful: "Nakatulong at Malinaw", fb_mismatch: "Hindi Tugma ang Ebidensya", fb_translation: "Problema sa Salin/Wika",
    copySummary: "Kopyahin ang Buod", summaryCopied: "Nakopya ang buod", feedbackSaved: "Na-save ang feedback sa log",
    logTitle: "Log ng session", copy: "Kopyahin", download: "I-download ang .json", close: "Isara", logCopied: "Nakopya ang log",
    ended: "Tapos na ang chat. I-click ang I-reset ang Chat para magsimula muli.", errorPrefix: "Error",
    translationFailed: "Hindi na-load ang translation model, kaya ang orihinal na teksto ang sinuri.",
    summaryClaim: "Pahayag", summaryVerdict: "Hatol", summarySource: "Pangunahing source",
  },
  ceb: {
    subtitle: "Gisusi ang mga pahayag gamit ang opisyal nga mga balita sa PCO",
    reset: "I-reset ang Chat",
    tab_mix: "Sagol nga Pinulongan", tab_sona: "SONA ug mga Programa", tab_cebu: "Cebu ug ASEAN 2026", tab_icc: "ICC ug Duterte",
    contextTitle: "Video ug mga source sa PCO", videoHeading: "Video", videoPlaceholder: "I-paste ang YouTube link…",
    loadVideo: "I-load ang video", noVideo: "Walay na-load nga video.", openYouTube: "Ablihi ang video sa YouTube ↗",
    sourcesHeading: "Mga source sa PCO", sourcesHint: "Ang hukom gibase lamang niining mga artikulo sa Presidential Communications Office.",
    sourcePlaceholder: "I-paste ang link sa artikulo sa pco.gov.ph…", addSource: "Idugang ang source",
    welcome: "Pagpili og pananglitan sa ibabaw o pag-type og pahayag. Akong susihon kini gamit lamang ang opisyal nga mga balita sa PCO ug ipakita ang ebidensya.",
    placeholder: "Pag-type og pahayag o pangutana sa English, Tagalog, Bisaya o sagol…",
    hint: "Ang hukom gibase lamang sa mga source sa PCO.", verify: "Susiha", checking: "Gisusi…",
    step1: "Gitino ang pinulongan ug code-switching", step2: "Gihubad ngadto sa English para sa pagsusi",
    step3: "Gipangita sa mga source sa PCO (TF-IDF)", step4: "Gipadagan ang NLI ug giandam ang pagpasabot",
    stepSkipped: "dili kinahanglan (English)", detecting: "Gitino…",
    "verdict.SUPPORTED": "Gisuportahan", "verdict.CONTRADICTED": "Gisupak", "verdict.INSUFFICIENT EVIDENCE": "Kulang ang Ebidensya",
    confidence: "Kasiguroan", noScore: "Gitubag gikan sa PCO · walay NLI score", detected: "Natino", evidence: "Ebidensya", response: "Tubag",
    evidenceLang: "English (PCO)", evaluatedClaim: "Gisusi nga pahayag", evaluatedQuestion: "Gisusi nga pangutana",
    originalInput: "Orihinal nga input", normalized: "Gihubad para sa pagsusi (EN)",
    keyTerms: "Mga yawe nga pulong nga nakita sa PCO", explanation: "Pagpasabot",
    sources: "Mga source ({n})", fromVideo: "Gikan sa video (konteksto)", tier: "Tier 1 · Opisyal nga gobyerno (PCO)",
    date: "Petsa", openSource: "Ablihi ang source ↗", jumpVideo: "Adto niining bahina ↗", noDate: "walay petsa",
    "stance.ENTAILMENT": "Nagsuporta", "stance.CONTRADICTION": "Nagsupak", "stance.NEUTRAL": "Neutral",
    "stance.ANSWER": "Tubag", "stance.RELATED": "May kalabotan",
    "stance.SUPPORTED": "Nagsuporta", "stance.CONTRADICTED": "Nagsupak", "stance.INSUFFICIENT EVIDENCE": "Neutral",
    fb_helpful: "Nakatabang ug Klaro", fb_mismatch: "Dili Motakdo ang Ebidensya", fb_translation: "Problema sa Hubad/Pinulongan",
    copySummary: "Kopyaha ang Sumaryo", summaryCopied: "Nakopya ang sumaryo", feedbackSaved: "Na-save ang feedback sa log",
    logTitle: "Log sa session", copy: "Kopyaha", download: "I-download ang .json", close: "Sirad-i", logCopied: "Nakopya ang log",
    ended: "Nahuman na ang chat. I-klik ang I-reset ang Chat aron magsugod pag-usab.", errorPrefix: "Error",
    translationFailed: "Wala ma-load ang translation model, mao nga ang orihinal nga teksto ang gisusi.",
    summaryClaim: "Pahayag", summaryVerdict: "Hukom", summarySource: "Pangunang source",
  },
};

// Explanation sentences, written in the user's dominant language (the detected language of the message).
// They only describe what the server decided; source text is never translated or changed.
const EXPLAIN = {
  en: {
    claim_SUPPORTED: "The PCO sources support this claim. The closest matching release agrees with it",
    claim_CONTRADICTED: "The PCO sources contradict this claim. The closest matching release says otherwise",
    claim_INSUFFICIENT: "None of the PCO sources clearly supports or contradicts this claim, so no verdict is given.",
    q_answer: "The PCO sources answer this question:",
    q_video_SUPPORTED: "What the video says about this matches the PCO sources",
    q_video_CONTRADICTED: "What the video says about this conflicts with the PCO sources",
    q_none: "The PCO sources do not answer this question directly.",
    no_sources: "None of the PCO sources mention this. Add a PCO article about it, then ask again.",
  },
  tl: {
    claim_SUPPORTED: "Sinusuportahan ito ng mga source ng PCO. Sang-ayon dito ang pinakamalapit na ulat",
    claim_CONTRADICTED: "Sinasalungat ito ng mga source ng PCO. Iba ang sinasabi ng pinakamalapit na ulat",
    claim_INSUFFICIENT: "Walang source ng PCO na malinaw na sumusuporta o sumasalungat dito, kaya walang hatol na ibinigay.",
    q_answer: "Sinasagot ito ng mga source ng PCO:",
    q_video_SUPPORTED: "Tugma sa mga source ng PCO ang sinasabi ng video tungkol dito",
    q_video_CONTRADICTED: "Salungat sa mga source ng PCO ang sinasabi ng video tungkol dito",
    q_none: "Hindi direktang sinasagot ng mga source ng PCO ang tanong na ito.",
    no_sources: "Walang binabanggit tungkol dito ang mga source ng PCO. Magdagdag ng artikulo ng PCO tungkol dito at subukang muli.",
  },
  ceb: {
    claim_SUPPORTED: "Gisuportahan kini sa mga source sa PCO. Miuyon niini ang labing duol nga balita",
    claim_CONTRADICTED: "Gisupak kini sa mga source sa PCO. Lahi ang giingon sa labing duol nga balita",
    claim_INSUFFICIENT: "Walay source sa PCO nga klarong nagsuporta o nagsupak niini, mao nga walay hukom nga gihatag.",
    q_answer: "Gitubag kini sa mga source sa PCO:",
    q_video_SUPPORTED: "Motakdo sa mga source sa PCO ang giingon sa video bahin niini",
    q_video_CONTRADICTED: "Supak sa mga source sa PCO ang giingon sa video bahin niini",
    q_none: "Dili direktang gitubag sa mga source sa PCO kini nga pangutana.",
    no_sources: "Walay gihisgutan bahin niini ang mga source sa PCO. Pagdugang og artikulo sa PCO bahin niini ug sulayi pag-usab.",
  },
};
const LANG_NAMES = { en: "English", tl: "Tagalog", ceb: "Bisaya" };
const isCodeSwitched = label => label === "Taglish" || label === "Bisglish";

// ---------------------------------------------------------------- example prompts (based on the PCO sources in documents/)
const CHIP_SETS = [
  { key: "mix", chips: [
    { title: "ASEAN leaders in Cebu", tag: "Bisglish (CEB+EN)", claim: "Kinsa ang mga leaders nga mitambong sa 48th ASEAN Summit sa Cebu?" },
    { title: "ICC jurisdiction", tag: "Taglish (TL+EN)", claim: "Totoo ba na the ICC has no jurisdiction daw sa Philippines?" },
    { title: "Rice price cap", tag: "Taglish (TL+EN)", claim: "Magkano ang price cap sa imported rice ngayon?" },
    { title: "Marcos on the ICC", tag: "Bisglish (CEB+EN)", claim: "Unsa man ang gisulti ni President Marcos about the ICC?" },
  ]},
  { key: "sona", chips: [
    { title: "Presidential Scholars aid", tag: "English (EN)", claim: "In his 2026 SONA, Marcos announced PhP100,000 in educational assistance for Presidential Scholars." },
    { title: "Scholars per barangay", tag: "Tagalog (TL)", claim: "Ilan ang Presidential Scholars sa bawat barangay?" },
    { title: "Imported rice price cap", tag: "English (EN)", claim: "Executive Order No. 118 set a PhP50 per kilogram price cap on imported rice." },
    { title: "UPLIFT households", tag: "English (EN)", claim: "How many households were expected to benefit from the expanded UPLIFT assistance?" },
  ]},
  { key: "cebu", chips: [
    { title: "Summit venue", tag: "English (EN)", claim: "Was the 48th ASEAN Summit held in Manila?" },
    { title: "Leaders who attended", tag: "English (EN)", claim: "Who are the leaders at the 48th ASEAN Summit in Cebu?" },
    { title: "Special non-working days", tag: "English (EN)", claim: "May 6 to 8, 2026 were declared special non-working days in Cebu City, Mandaue and Lapu-Lapu." },
    { title: "Leaders agreed on everything", tag: "English (EN)", claim: "Did all ASEAN leaders agree on every issue discussed during the 48th ASEAN Summit?" },
  ]},
  { key: "icc", chips: [
    { title: "No ICC jurisdiction", tag: "English (EN)", claim: "Marcos said the ICC has no jurisdiction over the Philippines." },
    { title: "Cooperation with the ICC", tag: "English (EN)", claim: "Marcos said the Philippines will cooperate with the ICC investigation." },
    { title: "What Marcos said", tag: "English (EN)", claim: "What did Marcos say about the ICC?" },
    { title: "Duterte scholarship", tag: "English (EN)", claim: "Duterte announced a new scholarship program." },
  ]},
];

// ---------------------------------------------------------------- state
let uiLang = "en";
let debugOn = false;
let busy = false;
let ended = false;
let queryCounter = 0;
const sessionLog = [];
const sessionStarted = new Date().toISOString();

const $ = id => document.getElementById(id);
const feed = $("feed");
const input = $("messageInput");
const verifyButton = $("verifyButton");

function t(key, vars = {}) {
  const text = (I18N[uiLang] && I18N[uiLang][key]) ?? I18N.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
}

// Create an element. Strings become text nodes; attrs.i18n makes the text follow the interface language.
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "i18n") { node.dataset.i18n = value; node.textContent = t(value, attrs.vars || {}); }
    else if (name === "vars") node.dataset.i18nVars = JSON.stringify(value);
    else if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// Re-translate every interface label on the page, including cards already in the feed.
function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach(node => {
    const vars = node.dataset.i18nVars ? JSON.parse(node.dataset.i18nVars) : {};
    node.textContent = t(node.dataset.i18n, vars);
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach(node => { node.placeholder = t(node.dataset.i18nPlaceholder); });
  root.querySelectorAll("[data-i18n-title]").forEach(node => { node.title = t(node.dataset.i18nTitle); });
  document.documentElement.lang = uiLang === "ceb" ? "ceb" : uiLang === "tl" ? "tl" : "en";
  if (busy) verifyButton.textContent = t("checking");
}

function toast(text) {
  const box = $("toast");
  box.textContent = text;
  box.hidden = false;
  box.classList.remove("show");
  void box.offsetWidth;
  box.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { box.hidden = true; }, 2200);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = el("textarea", { style: "position:fixed;opacity:0" }, text);
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

function scrollToBottom() {
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

const fmt = (value, digits = 3) => (typeof value === "number" ? value.toFixed(digits) : "—");
const cleanTitle = title => (title || "PCO article").replace(/ \(part \d+ of \d+\)$/, "");
function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "pco.gov.ph"; }
}

// ---------------------------------------------------------------- header controls
document.querySelectorAll("[data-ui-lang]").forEach(button => {
  button.addEventListener("click", () => {
    uiLang = button.dataset.uiLang;
    document.querySelectorAll("[data-ui-lang]").forEach(b => b.classList.toggle("active", b === button));
    applyI18n();
  });
});

$("debugToggle").addEventListener("click", () => {
  debugOn = !debugOn;
  document.body.classList.toggle("debug-on", debugOn);
  $("debugToggle").setAttribute("aria-pressed", String(debugOn));
});

function renderLog() {
  return JSON.stringify({ app: "VeriChat PH", session_started: sessionStarted, queries: sessionLog }, null, 2);
}
$("logButton").addEventListener("click", () => {
  $("logContent").textContent = renderLog();
  $("logModal").hidden = false;
});
$("logClose").addEventListener("click", () => { $("logModal").hidden = true; });
$("logModal").addEventListener("click", event => { if (event.target === $("logModal")) $("logModal").hidden = true; });
document.addEventListener("keydown", event => { if (event.key === "Escape") $("logModal").hidden = true; });
$("logCopy").addEventListener("click", async () => { await copyText(renderLog()); toast(t("logCopied")); });
$("logDownload").addEventListener("click", () => {
  const blob = new Blob([renderLog()], { type: "application/json" });
  const link = el("a", { href: URL.createObjectURL(blob), download: `verichat-session-${sessionStarted.slice(0, 10)}.json` });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
});

// ---------------------------------------------------------------- prompt chips
let activeTab = CHIP_SETS[0].key;
function renderChips() {
  const tabs = $("chipTabs");
  tabs.replaceChildren(...CHIP_SETS.map(set => el("button", {
    type: "button", role: "tab", class: set.key === activeTab ? "tab active" : "tab",
    "aria-selected": String(set.key === activeTab), i18n: `tab_${set.key}`,
    onclick: () => { activeTab = set.key; renderChips(); },
  })));
  const set = CHIP_SETS.find(s => s.key === activeTab);
  $("chipGrid").replaceChildren(...set.chips.map(chip => el("button", {
    type: "button", class: "chip-card", title: chip.claim,
    onclick: () => sendMessage(chip.claim),
  },
    el("span", { class: "chip-title" }, chip.title),
    el("span", { class: "chip-tag mono" }, chip.tag),
    el("span", { class: "chip-preview" }, chip.claim),
  )));
}

$("resetButton").addEventListener("click", () => {
  feed.querySelectorAll(":scope > :not(.welcome)").forEach(node => node.remove());
  ended = false;
  input.disabled = false;
  setBusy(false);
  input.value = "";
  updateCounter();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------------------------------------------------------------- input bar
function updateCounter() {
  $("charCounter").textContent = `${input.value.length} / 500`;
}
function setBusy(value) {
  busy = value;
  verifyButton.disabled = value || ended;
  verifyButton.dataset.i18n = value ? "checking" : "verify";
  verifyButton.textContent = t(verifyButton.dataset.i18n);
  document.querySelectorAll(".chip-card").forEach(chip => { chip.disabled = value || ended; });
}
input.addEventListener("input", updateCounter);
input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    $("chatForm").requestSubmit();
  }
});
$("chatForm").addEventListener("submit", event => {
  event.preventDefault();
  sendMessage(input.value);
});

// ---------------------------------------------------------------- 4-stage progress card
function addUserBubble(text) {
  feed.append(el("div", { class: "user-row" }, el("div", { class: "user-bubble" }, text)));
}

function addProgressCard() {
  const steps = ["step1", "step2", "step3", "step4"].map(key =>
    el("li", { class: "step" }, el("span", { class: "step-icon", "aria-hidden": "true" }), el("span", { class: "step-label", i18n: key }),
       el("span", { class: "step-note mono" })));
  const badge = el("span", { class: "mono badge", i18n: "detecting" });
  const card = el("div", { class: "card progress-card" }, el("div", { class: "progress-head" }, badge), el("ol", { class: "steps" }, steps));
  feed.append(card);
  scrollToBottom();
  // The server runs all four stages in one request, so the steps advance on a timer while we wait,
  // and are all marked done when the response arrives.
  let index = 0;
  steps[0].classList.add("active");
  const timer = setInterval(() => {
    if (index >= steps.length - 1) return;
    steps[index].classList.replace("active", "done");
    index += 1;
    steps[index].classList.add("active");
  }, 450);
  return {
    card,
    finish(data) {
      clearInterval(timer);
      steps.forEach(step => { step.classList.remove("active"); step.classList.add("done"); });
      const understood = data && data.understood;
      if (understood) {
        badge.removeAttribute("data-i18n");
        badge.textContent = understood.label;
        if (!understood.translated && understood.language === "en") {
          steps[1].classList.add("skipped");
          const note = steps[1].querySelector(".step-note");
          note.dataset.i18n = "stepSkipped";
          note.textContent = t("stepSkipped");
        }
      } else {
        badge.textContent = "—";
        badge.removeAttribute("data-i18n");
      }
      card.classList.add("finished");
    },
  };
}

// ---------------------------------------------------------------- 5-zone verification card
function dominantLanguage(understood) {
  return understood && EXPLAIN[understood.language] ? understood.language : "en";
}

// Which retrieved passages the explanation should cite.
function findCitations(data) {
  const evidence = data.evidence || [];
  const video = data.video_evidence || [];
  const citations = { decisive: -1, answers: [], videoDecisive: -1 };
  if (data.mode === "fact_check" && data.result !== "INSUFFICIENT EVIDENCE") {
    citations.decisive = evidence.findIndex(item =>
      item.label === data.nli && Math.abs(item.confidence - data.confidence) < 0.0006);
  }
  (data.answer || []).forEach(answer => {
    let index = evidence.findIndex(item => item.url === answer.url && (item.content || "").includes(answer.sentence.slice(0, 60)));
    if (index < 0) index = evidence.findIndex(item => item.url === answer.url);
    citations.answers.push({ sentence: answer.sentence, index });
  });
  if (data.mode === "lookup" && (data.result === "SUPPORTED" || data.result === "CONTRADICTED")) {
    citations.videoDecisive = video.findIndex(item => item.label === data.result);
  }
  return citations;
}

function stanceKey(data, item, index, citations, isVideo) {
  if (isVideo) return item.label ? `stance.${item.label}` : null;
  if (data.mode === "fact_check") return item.label ? `stance.${item.label}` : null;
  return citations.answers.some(a => a.index === index) ? "stance.ANSWER" : "stance.RELATED";
}

function keyTerms(english, evidence) {
  const sourceText = evidence.map(item => `${item.title} ${item.content}`).join(" ").toLowerCase();
  const found = new Map();
  const pattern = /\b(?:\d[\w,.%-]*|[A-Z][\w'-]*(?:\s+(?:No\.\s+)?[A-Z0-9][\w'.-]*)*)/g;
  for (const match of english.matchAll(pattern)) {
    const term = match[0].replace(/[.,]$/, "");
    const first = term.split(/\s+/)[0];
    if (term.length < 2 || ["Was", "Is", "Did", "Who", "What", "Where", "When", "How", "The", "In", "Does", "Are"].includes(term)) continue;
    const value = ["Was", "Is", "Did", "Who", "What", "Where", "When", "How", "The", "In", "Does", "Are"].includes(first)
      ? term.split(/\s+/).slice(1).join(" ") : term;
    if (!value || !sourceText.includes(value.toLowerCase())) continue;
    found.set(value, /^\d/.test(value) ? "Number" : "Name");
  }
  return [...found.entries()].slice(0, 8);
}

function citeBadge(card, number) {
  return el("button", { type: "button", class: "cite mono", onclick: () => openSource(card, number) }, `[${number}]`);
}

function openSource(card, number) {
  const drawer = card.querySelector(".sources-drawer");
  drawer.open = true;
  const target = card.querySelector(`[data-source="${number}"]`);
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.remove("pulse");
  void target.offsetWidth;
  target.classList.add("pulse");
}

function buildResponseCard(data, entry, clientMs) {
  const verdict = data.result || "INSUFFICIENT EVIDENCE";
  const tone = verdict === "SUPPORTED" ? "supported" : verdict === "CONTRADICTED" ? "contradicted" : "insufficient";
  const understood = data.understood || { original: entry.input, english: entry.input, language: "en", label: "English", translated: false };
  const responseLang = dominantLanguage(understood);
  const words = EXPLAIN[responseLang];
  const evidence = data.evidence || [];
  const video = data.video_evidence || [];
  const citations = findCitations(data);
  const card = el("article", { class: `card response-card ${tone}` });

  // Zone 1 – verdict & language provenance
  const icon = { supported: "✓", contradicted: "✕", insufficient: "!" }[tone];
  let confidence = null;
  if (typeof data.confidence === "number") confidence = data.confidence;
  else if (citations.videoDecisive >= 0) confidence = video[citations.videoDecisive].confidence;
  const zone1 = el("div", { class: "zone zone1" },
    el("div", { class: "verdict-row" },
      el("span", { class: `verdict-badge ${tone}` }, el("span", { class: "verdict-icon", "aria-hidden": "true" }, icon),
         el("span", { i18n: `verdict.${verdict}` })),
      confidence === null
        ? el("span", { class: "pill mono", i18n: "noScore" })
        : el("span", { class: "pill mono" }, el("span", { i18n: "confidence" }), ` ${fmt(confidence)}`),
      el("span", { class: "query-id mono" }, entry.query_id)),
    el("div", { class: "provenance" },
      el("span", { class: "badge mono" }, el("span", { i18n: "detected" }), `: ${understood.label}`),
      el("span", { class: "badge mono" }, el("span", { i18n: "evidence" }), ": ", el("span", { i18n: "evidenceLang" })),
      el("span", { class: "badge mono" }, el("span", { i18n: "response" }), `: ${LANG_NAMES[responseLang]}`)));

  // Debug telemetry strip (shown only when the header toggle is on)
  const mixed = isCodeSwitched(understood.label);
  const serverMs = typeof data.elapsed_seconds === "number" ? Math.round(data.elapsed_seconds * 1000) : null;
  const nliMs = typeof data.nli_seconds === "number" ? Math.round(data.nli_seconds * 1000) : null;
  const topLabel = data.mode === "fact_check" ? data.nli
    : citations.videoDecisive >= 0 ? { SUPPORTED: "ENTAILMENT", CONTRADICTED: "CONTRADICTION" }[verdict] : null;
  const share = confidence === null ? 0 : Math.round(confidence * 100);
  const barSegment = (label, cls) => el("span", { class: `seg ${cls}`, style: `width:${topLabel === label ? share : 0}%` });
  const debug = el("div", { class: "debug-strip mono" },
    el("div", { class: "debug-grid" },
      el("span", {}, `code_switched: ${mixed}`),
      el("span", {}, `dominant_lang: ${understood.language}`),
      el("span", {}, `translated: ${understood.translated}`),
      el("span", {}, `mode: ${data.mode || "—"}`),
      el("span", {}, `nli: ${nliMs ?? "—"} ms`),
      el("span", {}, `server_other: ${serverMs !== null && nliMs !== null ? serverMs - nliMs : serverMs ?? "—"} ms`),
      el("span", {}, `server_total: ${serverMs ?? "—"} ms`),
      el("span", {}, `round_trip: ${clientMs} ms`),
      el("span", {}, `top_tfidf: ${evidence.length ? fmt(evidence[0].similarity) : "—"}`),
      el("span", {}, `passages: ${evidence.length} PCO + ${video.length} video`)),
    el("div", { class: "nli-bar-row" },
      el("span", {}, `NLI ${topLabel || "—"} ${confidence === null ? "" : fmt(confidence)}`),
      el("span", { class: "nli-bar", title: "Share of probability given to the winning label; the other two labels share the rest" },
        barSegment("ENTAILMENT", "entail"), barSegment("NEUTRAL", "neutral"), barSegment("CONTRADICTION", "contradict"),
        el("span", { class: "seg rest", style: `width:${topLabel ? 100 - share : 100}%` }))),
    el("div", { class: "debug-legend" },
      el("span", {}, el("i", { class: "sw entail" }), "Entail"), el("span", {}, el("i", { class: "sw neutral" }), "Neutral"),
      el("span", {}, el("i", { class: "sw contradict" }), "Contradict"), el("span", {}, el("i", { class: "sw rest" }), "other 2 labels")));

  // Zone 2 – evaluated claim & key terms
  const isQuestion = data.mode === "lookup";
  const claimBlock = understood.translated
    ? el("div", { class: "dual-claim" },
        el("div", {}, el("div", { class: "zone-label", i18n: "originalInput" }), el("p", { class: "claim-text" }, understood.original)),
        el("div", {}, el("div", { class: "zone-label", i18n: "normalized" }), el("p", { class: "claim-text" }, understood.english)))
    : el("p", { class: "claim-text" }, understood.original || entry.input);
  const terms = keyTerms(understood.english || understood.original || "", evidence);
  const zone2 = el("div", { class: "zone zone2" },
    el("div", { class: "zone-label", i18n: isQuestion ? "evaluatedQuestion" : "evaluatedClaim" }),
    claimBlock,
    understood.language !== "en" && !understood.translated ? el("p", { class: "small warn", i18n: "translationFailed" }) : null,
    terms.length ? el("div", { class: "terms" },
      el("span", { class: "zone-label inline", i18n: "keyTerms" }),
      terms.map(([value, type]) => el("span", { class: "term mono" }, `${type}: ${value}`))) : null);

  // Zone 3 – grounded explanation in the dominant language, with citation badges
  const explanation = el("div", { class: "explanation" });
  const videoNumber = index => evidence.length + index + 1;
  if (!evidence.length) {
    explanation.append(el("p", {}, words.no_sources));
  } else if (data.mode === "fact_check") {
    if (verdict === "INSUFFICIENT EVIDENCE" || citations.decisive < 0) {
      explanation.append(el("p", {}, words.claim_INSUFFICIENT));
    } else {
      explanation.append(el("p", {}, `${words[`claim_${verdict}`]} `, citeBadge(card, citations.decisive + 1), "."));
    }
  } else {
    if (citations.videoDecisive >= 0) {
      explanation.append(el("p", {}, `${words[`q_video_${verdict}`]} `, citeBadge(card, videoNumber(citations.videoDecisive)), "."));
    }
    if (citations.answers.length) {
      explanation.append(el("p", {}, words.q_answer));
      citations.answers.forEach(answer => explanation.append(el("blockquote", { class: "answer-quote" },
        answer.sentence, " ", answer.index >= 0 ? citeBadge(card, answer.index + 1) : null)));
    } else if (citations.videoDecisive < 0) {
      explanation.append(el("p", {}, words.q_none));
    }
  }
  const zone3 = el("div", { class: "zone zone3" }, el("div", { class: "zone-label", i18n: "explanation" }), explanation);

  // Zone 4 – expandable sources drawer
  const sourceItem = (item, index, isVideo) => {
    const number = isVideo ? videoNumber(index) : index + 1;
    const stance = stanceKey(data, item, index, citations, isVideo);
    const stanceClass = stance ? stance.split(".")[1].toLowerCase().replace(/ /g, "-") : "";
    const isYouTube = (item.url || "").startsWith("https://www.youtube.com/");
    return el("li", { class: "source-item", "data-source": number },
      el("div", { class: "source-head" },
        el("span", { class: "source-index mono" }, String(number)),
        el("span", { class: "domain mono" }, isVideo ? "youtube.com" : hostOf(item.url)),
        isVideo ? null : el("span", { class: "tier mono", i18n: "tier" }),
        stance ? el("span", { class: `stance mono ${stanceClass}`, i18n: stance }) : null,
        typeof item.confidence === "number" ? el("span", { class: "muted mono small" }, fmt(item.confidence, 2)) : null),
      el("div", { class: "source-title" }, cleanTitle(item.title)),
      el("blockquote", { class: "quote" }, item.content || ""),
      item.content_english ? el("blockquote", { class: "quote translated" }, `EN: ${item.content_english}`) : null,
      el("div", { class: "source-meta small" },
        el("span", {}, el("span", { i18n: "date" }), ": ", item.date ? item.date : el("span", { i18n: "noDate" })),
        item.url ? el("a", { href: item.url, target: "_blank", rel: "noopener noreferrer", i18n: isYouTube ? "jumpVideo" : "openSource" }) : null));
  };
  const drawer = el("details", { class: "zone sources-drawer" },
    el("summary", { i18n: "sources", vars: { n: evidence.length + video.length } }),
    el("ol", { class: "source-items" }, evidence.map((item, index) => sourceItem(item, index, false))),
    video.length ? el("div", { class: "zone-label video-label", i18n: "fromVideo" }) : null,
    video.length ? el("ol", { class: "source-items" }, video.map((item, index) => sourceItem(item, index, true))) : null);

  // Zone 5 – micro-feedback & share
  const FEEDBACK_VALUES = { fb_helpful: "helpful_clear", fb_mismatch: "evidence_doesnt_match", fb_translation: "translation_language_issue" };
  const feedbackButtons = ["fb_helpful", "fb_mismatch", "fb_translation"].map(key => el("button", {
    type: "button", class: "feedback", i18n: key,
    onclick: event => {
      const value = FEEDBACK_VALUES[key];
      const chosen = entry.feedback === value ? null : value;
      entry.feedback = chosen;
      feedbackButtons.forEach(button => button.classList.toggle("selected", button === event.currentTarget && chosen !== null));
      if (chosen) toast(t("feedbackSaved"));
    },
  }));
  const zone5 = el("div", { class: "zone zone5" },
    el("div", { class: "feedback-row" }, feedbackButtons),
    el("button", { type: "button", class: "copy-summary", i18n: "copySummary", onclick: async () => {
      await copyText(buildSummary(data, entry, understood, verdict, confidence, evidence, citations));
      toast(t("summaryCopied"));
    }}));

  card.append(zone1, debug, zone2, zone3, drawer, zone5);
  return card;
}

function buildSummary(data, entry, understood, verdict, confidence, evidence, citations) {
  const top = citations.decisive >= 0 ? evidence[citations.decisive]
    : citations.answers.length && citations.answers[0].index >= 0 ? evidence[citations.answers[0].index] : evidence[0];
  return [
    `VeriChat PH · ${entry.query_id}`,
    `${t("summaryClaim")}: ${understood.original}`,
    understood.translated ? `EN: ${understood.english}` : null,
    `${t("summaryVerdict")}: ${t(`verdict.${verdict}`)}${confidence === null ? "" : ` (${t("confidence")} ${fmt(confidence)})`}`,
    top ? `${t("summarySource")}: ${cleanTitle(top.title)}${top.date ? ` (${top.date})` : ""} ${top.url || ""}` : null,
  ].filter(Boolean).join("\n");
}

// ---------------------------------------------------------------- sending a message
function addNotice(text, isError = false) {
  feed.append(el("div", { class: `card notice${isError ? " error" : ""}` }, text));
  scrollToBottom();
}

function endChat() {
  ended = true;
  input.disabled = true;
  setBusy(false);
  feed.append(el("div", { class: "card notice", i18n: "ended" }));
  scrollToBottom();
}

async function sendMessage(text) {
  const message = text.trim().slice(0, 500);
  if (!message || busy || ended) return;
  addUserBubble(message);
  input.value = "";
  updateCounter();
  if (["stop", "end", "exit", "quit"].includes(message.toLowerCase().replace(/[.!?]/g, ""))) {
    endChat();
    return;
  }
  setBusy(true);
  const progress = addProgressCard();
  const started = performance.now();
  queryCounter += 1;
  const entry = { query_id: `Q-${String(queryCounter).padStart(3, "0")}`, timestamp: new Date().toISOString(), input: message, ui_language: uiLang };
  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await response.json();
    const clientMs = Math.round(performance.now() - started);
    progress.finish(data);
    if (!response.ok) throw new Error(data.error || "The request failed.");
    if (data.ended) { progress.card.remove(); endChat(); return; }

    const understood = data.understood || {};
    Object.assign(entry, {
      detected_language: understood.label || "English",
      code_switched: isCodeSwitched(understood.label),
      translated: !!understood.translated,
      normalized_english: understood.english || message,
      mode: data.mode,
      verdict: data.result || "INSUFFICIENT EVIDENCE",
      nli_label: data.nli || null,
      confidence: typeof data.confidence === "number" ? data.confidence : null,
      top_source: data.evidence && data.evidence.length ? cleanTitle(data.evidence[0].title) : null,
      answer: (data.answer || []).map(a => a.sentence),
      response_language: LANG_NAMES[dominantLanguage(data.understood)],
      timings_ms: {
        nli: typeof data.nli_seconds === "number" ? Math.round(data.nli_seconds * 1000) : null,
        server_total: typeof data.elapsed_seconds === "number" ? Math.round(data.elapsed_seconds * 1000) : null,
        round_trip: clientMs,
      },
      feedback: null,
    });
    sessionLog.push(entry);
    feed.append(buildResponseCard(data, entry, clientMs));
    scrollToBottom();
  } catch (error) {
    progress.finish(null);
    Object.assign(entry, { error: error.message, feedback: null });
    sessionLog.push(entry);
    addNotice(`${t("errorPrefix")}: ${error.message || "Could not reach the local server."}`, true);
  } finally {
    if (!ended) {
      setBusy(false);
      input.focus();
    }
  }
}

// ---------------------------------------------------------------- video (unchanged behaviour, new look)
function getYouTubeId(text) {
  let url;
  try { url = new URL(text.trim()); } catch { return null; }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const match = url.pathname.match(/^\/(?:embed|live|shorts|v)\/([^/?#]+)/);
      id = match ? match[1] : null;
    }
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

let videoStatus = "";
let sourceCountText = "";
function updateContextStatus() {
  $("contextStatus").textContent = [videoStatus, sourceCountText].filter(Boolean).join(" · ");
}

$("videoForm").addEventListener("submit", async event => {
  event.preventDefault();
  const id = getYouTubeId($("videoUrlInput").value);
  if (!id) {
    $("videoError").textContent = "That doesn't look like a valid YouTube link.";
    $("videoError").hidden = false;
    return;
  }
  $("videoError").hidden = true;
  $("videoPlayer").src = `https://www.youtube.com/embed/${id}`;
  $("videoFrame").hidden = false;
  $("videoEmpty").hidden = true;
  $("videoLinkRow").hidden = false;
  $("videoLink").href = `https://www.youtube.com/watch?v=${id}`;
  await loadTranscript(id);
});

async function loadTranscript(id) {
  const button = $("videoForm").querySelector("button");
  button.disabled = true;
  setBusy(true);
  try {
    const response = await fetch("/load_video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: id }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load the video.");
    if (data.captions) {
      const kind = data.auto_generated ? "auto-generated" : "uploaded";
      videoStatus = `▶ ${data.segments} caption passages`;
      addNotice(`Captions loaded for “${data.title}” (${data.segments} passages, ${kind} ${data.language}). ` +
        "Claims are checked against PCO; matching video passages are shown for context.");
    } else {
      videoStatus = "▶ no captions";
      addNotice(data.note || "This video has no captions. Claims are still checked against the PCO sources.");
    }
    updateContextStatus();
  } catch (error) {
    addNotice(error.message || "Could not reach the local server.", true);
  } finally {
    button.disabled = false;
    setBusy(false);
  }
}

// ---------------------------------------------------------------- PCO sources (unchanged behaviour, new look)
function showSourceStatus(text, isError = false) {
  const status = $("sourceStatus");
  status.textContent = text;
  status.classList.toggle("form-error", isError);
  status.hidden = false;
}

async function refreshSources() {
  try {
    const data = await (await fetch("/sources")).json();
    $("sourceCount").textContent = `(${data.count})`;
    sourceCountText = `${data.count} PCO sources`;
    updateContextStatus();
    $("sourceList").replaceChildren(...data.articles.map(article => el("li", {},
      article.url ? el("a", { href: article.url, target: "_blank", rel: "noopener noreferrer" }, article.title || article.url) : article.title,
      article.date ? el("span", { class: "muted" }, ` · ${article.date}`) : null)));
  } catch {
    showSourceStatus("Could not load the PCO source list.", true);
  }
}

$("sourceForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("sourceForm").querySelector("button");
  button.disabled = true;
  showSourceStatus("Fetching the PCO article…");
  try {
    const response = await fetch("/add_source", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: $("sourceUrlInput").value.trim() }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not add that article.");
    showSourceStatus(`Added “${data.title}”${data.date ? ` (${data.date})` : ""}. Saved as documents/${data.file}.`);
    $("sourceUrlInput").value = "";
    await refreshSources();
  } catch (error) {
    showSourceStatus(error.message, true);
  } finally {
    button.disabled = false;
  }
});

// ---------------------------------------------------------------- start
renderChips();
applyI18n();
updateCounter();
refreshSources();
