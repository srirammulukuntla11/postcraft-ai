const form = document.getElementById('generateForm');
const rawInfoEl = document.getElementById('rawInfo');
const linksEl = document.getElementById('links');
const audienceEl = document.getElementById('audience');
const goalEl = document.getElementById('goal');
const apiKeyEl = document.getElementById('apiKey');

const navInputBtn = document.getElementById('navInputBtn');
const navResultsBtn = document.getElementById('navResultsBtn');
const backToInputBtn = document.getElementById('backToInputBtn');
const inputView = document.getElementById('inputView');
const resultsView = document.getElementById('resultsView');

const envStatusBtn = document.getElementById('envStatusBtn');
const envStatusText = document.getElementById('envStatusText');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');

const historyBtn = document.getElementById('historyBtn');
const historyCount = document.getElementById('historyCount');
const historyDrawer = document.getElementById('historyDrawer');
const closeHistoryBtn = document.getElementById('closeHistoryBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const historyList = document.getElementById('historyList');

const generateBtn = document.getElementById('generateBtn');
const btnText = document.getElementById('btnText');
const btnSpinner = document.getElementById('btnSpinner');
const errorBanner = document.getElementById('errorBanner');
const loadSampleBtn = document.getElementById('loadSampleBtn');
const clearFormBtn = document.getElementById('clearFormBtn');

const dropZone = document.getElementById('dropZone');
const imagesInput = document.getElementById('imagesInput');
const imagePreviewList = document.getElementById('imagePreviewList');

const versionTabs = document.getElementById('versionTabs');
const activePostStage = document.getElementById('activePostStage');
const viewModeToggle = document.getElementById('viewModeToggle');
const analysisBar = document.getElementById('analysisBar');
const recommendationBanner = document.getElementById('recommendationBanner');
const firstCommentCard = document.getElementById('firstCommentCard');
const firstCommentText = document.getElementById('firstCommentText');
const copyCommentBtn = document.getElementById('copyCommentBtn');

const lengthSelect = document.getElementById('lengthSelect');
const feedbackInput = document.getElementById('feedbackInput');
const regenerateBtn = document.getElementById('regenerateBtn');
const regenBtnText = document.getElementById('regenBtnText');
const regenSpinner = document.getElementById('regenSpinner');
const toastEl = document.getElementById('toast');

const hooksModal = document.getElementById('hooksModal');
const closeHooksBtn = document.getElementById('closeHooksBtn');
const cancelHooksBtn = document.getElementById('cancelHooksBtn');
const moreHooksBtn = document.getElementById('moreHooksBtn');
const hooksLoading = document.getElementById('hooksLoading');
const hooksError = document.getElementById('hooksError');
const hooksList = document.getElementById('hooksList');

const HISTORY_KEY = 'postcraft_history_v1';
let attachedImages = [];
let currentResult = null;
let selectedVersionId = null;
let viewMode = 'edit';
let toastTimer = null;
let activeHookVersion = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2200);
}

/* Step Switching */
function showStep(step) {
  const isResults = step === 'results' && currentResult;
  inputView.classList.toggle('hidden', isResults);
  resultsView.classList.toggle('hidden', !isResults);
  navInputBtn.classList.toggle('active', !isResults);
  navResultsBtn.classList.toggle('active', isResults);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

navInputBtn.addEventListener('click', () => showStep('input'));
backToInputBtn.addEventListener('click', () => showStep('input'));
navResultsBtn.addEventListener('click', () => {
  if (currentResult) showStep('results');
});

async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.hasEnvKey) {
      envStatusText.textContent = 'API Connected (.env)';
      envStatusBtn.classList.add('ok');
    } else if (apiKeyEl.value.trim()) {
      envStatusText.textContent = 'API Connected (Session)';
      envStatusBtn.classList.add('ok');
    } else {
      envStatusText.textContent = 'Set API Key';
      envStatusBtn.classList.remove('ok');
    }
  } catch {
    envStatusText.textContent = 'Server Offline';
    envStatusBtn.classList.remove('ok');
  }
}

/* Settings Modal */
envStatusBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
saveSettingsBtn.addEventListener('click', () => {
  settingsModal.classList.add('hidden');
  checkHealth();
  showToast('API settings updated');
});
settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) settingsModal.classList.add('hidden');
});

/* History */
function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveToHistory(entry) {
  const list = getHistory();
  list.unshift(entry);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 15)));
  updateHistoryBadge();
}

function updateHistoryBadge() {
  const count = getHistory().length;
  historyCount.textContent = count;
  historyCount.classList.toggle('hidden', count === 0);
}

function renderHistoryDrawer() {
  const list = getHistory();
  historyList.innerHTML = '';
  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.style.textAlign = 'center';
    empty.style.marginTop = '32px';
    empty.textContent = 'No saved generations yet. Generate your first post!';
    historyList.appendChild(empty);
    return;
  }

  list.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item';

    const top = document.createElement('div');
    top.className = 'history-item-top';
    const tag = document.createElement('span');
    tag.textContent = item.data?.analysis?.topicType || 'Post';
    const date = document.createElement('span');
    date.textContent = new Date(item.createdAt).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    top.append(tag, date);

    const title = document.createElement('div');
    title.className = 'history-item-title';
    title.textContent = item.rawInfo;

    btn.append(top, title);
    btn.addEventListener('click', () => {
      rawInfoEl.value = item.rawInfo || '';
      linksEl.value = item.links || '';
      audienceEl.value = item.audience || '';
      goalEl.value = item.goal || '';
      currentResult = item.data;
      selectedVersionId = currentResult.recommendedId || currentResult.versions?.[0]?.id;
      navResultsBtn.disabled = false;
      renderResults(currentResult);
      showStep('results');
      historyDrawer.classList.add('hidden');
      showToast('Loaded from history');
    });
    historyList.appendChild(btn);
  });
}

historyBtn.addEventListener('click', () => {
  renderHistoryDrawer();
  historyDrawer.classList.remove('hidden');
});
closeHistoryBtn.addEventListener('click', () => historyDrawer.classList.add('hidden'));
historyDrawer.addEventListener('click', (e) => {
  if (e.target === historyDrawer) historyDrawer.classList.add('hidden');
});
clearHistoryBtn.addEventListener('click', () => {
  localStorage.removeItem(HISTORY_KEY);
  updateHistoryBadge();
  renderHistoryDrawer();
  showToast('History cleared');
});

/* Sample & Clear */
loadSampleBtn.addEventListener('click', () => {
  rawInfoEl.value = `I built RealityTrace AI for BUILDFEST 2026 — an investigation-support platform that turns messy multi-format digital evidence (PDFs, chat logs, images, text) into structured chronological timelines and interactive relationship graphs.
Problem: Investigators and analysts waste hours manually connecting scattered digital records and spotting contradictions.
Key features:
- Multi-format ingestion (PDF, logs, messages, images)
- NLP & OCR automatic entity + timeline extraction
- Discrepancy detection that flags contradictions for human review
- Interactive NetworkX relationship graph
Tech stack: React, Python, FastAPI, MongoDB Atlas, spaCy, NetworkX.`;
  linksEl.value = `Live Demo: https://realitytrace-ai.example.com
GitHub: https://github.com/example/realitytrace-ai`;
  audienceEl.value = 'AI Engineers, Hackathon Judges, Tech Recruiters';
  goalEl.value = 'Showcase the project and get feedback';
  showToast('Sample loaded');
});

clearFormBtn.addEventListener('click', () => {
  rawInfoEl.value = '';
  linksEl.value = '';
  audienceEl.value = '';
  goalEl.value = '';
  attachedImages = [];
  renderImagePreviews();
  clearError();
});

/* Bold Unicode Formatter */
function toUnicodeBold(text) {
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d5d4 + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d5ee + (code - 97));
      if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ec + (code - 48));
      return ch;
    })
    .join('');
}

function formatLinkedInBold(content) {
  return (content || '').replace(/\*\*(.+?)\*\*/g, (_, inner) => toUnicodeBold(inner));
}

/* Images */
function renderImagePreviews() {
  imagePreviewList.innerHTML = '';
  if (attachedImages.length === 0) {
    imagePreviewList.classList.add('hidden');
    return;
  }
  imagePreviewList.classList.remove('hidden');

  attachedImages.forEach((img, index) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'image-thumb';

    const imageEl = document.createElement('img');
    imageEl.src = img.previewUrl;
    imageEl.alt = img.name || `Image ${index + 1}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-img-btn';
    removeBtn.textContent = '×';
    removeBtn.title = 'Remove image';
    removeBtn.addEventListener('click', () => {
      attachedImages.splice(index, 1);
      renderImagePreviews();
    });

    wrapper.append(imageEl, removeBtn);
    imagePreviewList.appendChild(wrapper);
  });
}

function readFileAsImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const base64 = dataUrl.split(',')[1];
      resolve({
        name: file.name || 'pasted-image.png',
        mimeType: file.type || 'image/png',
        data: base64,
        previewUrl: dataUrl
      });
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

async function addImageFiles(fileList) {
  const imageFiles = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (!imageFiles.length) return;

  const remainingSlots = 5 - attachedImages.length;
  if (remainingSlots <= 0) {
    showToast('Maximum 5 images allowed');
    return;
  }

  try {
    const loaded = await Promise.all(imageFiles.slice(0, remainingSlots).map(readFileAsImage));
    attachedImages = [...attachedImages, ...loaded];
    renderImagePreviews();
    showToast(`Added ${loaded.length} image${loaded.length > 1 ? 's' : ''}`);
  } catch (err) {
    showError(err.message);
  }
}

dropZone.addEventListener('click', () => imagesInput.click());
imagesInput.addEventListener('change', async (e) => {
  await addImageFiles(e.target.files);
  imagesInput.value = '';
});
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', async (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  await addImageFiles(e.dataTransfer.files);
});
document.addEventListener('paste', async (e) => {
  const items = Array.from(e.clipboardData?.items || []);
  const files = items
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter(Boolean);
  if (files.length) await addImageFiles(files);
});

/* View Mode */
viewModeToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  viewMode = btn.dataset.mode;
  viewModeToggle.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
  if (currentResult) renderActivePost(currentResult);
});

function setLoading(isLoading, isRegen = false) {
  generateBtn.disabled = isLoading;
  regenerateBtn.disabled = isLoading;
  if (isRegen) {
    regenBtnText.textContent = isLoading ? 'Regenerating...' : 'Regenerate 3 Versions';
    regenSpinner.classList.toggle('hidden', !isLoading);
  } else {
    btnText.textContent = isLoading ? 'Analyzing & Writing Top 3...' : 'Generate Top 3 Posts';
    btnSpinner.classList.toggle('hidden', !isLoading);
  }
}

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove('hidden');
}

function clearError() {
  errorBanner.textContent = '';
  errorBanner.classList.add('hidden');
}

async function copyText(text, label = 'Copied to clipboard!') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    showToast('Copy failed — please copy manually');
  }
}

function createLinkedInPreview(version) {
  const box = document.createElement('div');
  box.className = 'li-preview';

  const author = document.createElement('div');
  author.className = 'li-author';
  const avatar = document.createElement('div');
  avatar.className = 'li-avatar';
  avatar.textContent = 'You';
  const info = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'li-name';
  name.textContent = 'Your Name • 1st';
  const meta = document.createElement('div');
  meta.className = 'li-meta';
  meta.textContent = 'Just now • 🌐';
  info.append(name, meta);
  author.append(avatar, info);

  const fullText = version.formattedContent || '';
  const foldLimit = 210;
  const needsFold = fullText.length > foldLimit;
  let expanded = false;

  const body = document.createElement('div');
  body.className = 'li-body';
  body.textContent = needsFold ? `${fullText.slice(0, foldLimit).trimEnd()}...` : fullText;
  box.append(author, body);

  if (needsFold) {
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'li-see-more';
    toggleBtn.textContent = '...see more';
    toggleBtn.addEventListener('click', () => {
      expanded = !expanded;
      body.textContent = expanded ? fullText : `${fullText.slice(0, foldLimit).trimEnd()}...`;
      toggleBtn.textContent = expanded ? 'Show less' : '...see more';
    });
    box.appendChild(toggleBtn);
  }

  const actions = document.createElement('div');
  actions.className = 'li-actions';
  actions.innerHTML = '<span>👍 Like</span><span>💬 Comment</span><span>🔁 Repost</span><span>📤 Send</span>';
  box.appendChild(actions);

  return box;
}

function renderVersionTabs(data) {
  versionTabs.innerHTML = '';
  const sorted = [...(data.versions || [])].sort((a, b) => {
    if (a.id === data.recommendedId) return -1;
    if (b.id === data.recommendedId) return 1;
    return a.id - b.id;
  });

  sorted.forEach((v) => {
    const isRec = v.id === data.recommendedId;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = `ver-tab${v.id === selectedVersionId ? ' active' : ''}${isRec ? ' recommended-tab' : ''}`;
    tab.textContent = `${isRec ? '⭐ ' : ''}V${v.id}: ${v.styleName}`;
    tab.addEventListener('click', () => {
      selectedVersionId = v.id;
      renderVersionTabs(data);
      renderActivePost(data);
    });
    versionTabs.appendChild(tab);
  });
}

function renderActivePost(data) {
  const version = (data.versions || []).find((v) => v.id === selectedVersionId) || data.versions?.[0];
  if (!version) return;

  if (version.formattedContent === undefined) {
    version.formattedContent = formatLinkedInBold(version.content);
  }

  const isRecommended = version.id === data.recommendedId;
  activePostStage.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'post-stage-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'post-stage-title';
  title.textContent = `Version ${version.id}: ${version.styleName}`;
  const sub = document.createElement('p');
  sub.className = 'post-stage-sub';
  sub.textContent = version.bestFor || '';
  titleWrap.append(title, sub);
  header.appendChild(titleWrap);

  if (isRecommended) {
    const badge = document.createElement('span');
    badge.className = 'best-badge';
    badge.textContent = '⭐ Recommended Best Pick';
    header.appendChild(badge);
  }

  activePostStage.appendChild(header);

  const charCount = document.createElement('span');
  charCount.className = 'char-count';
  charCount.textContent = `${version.formattedContent.length} / 3000 chars`;

  if (viewMode === 'preview') {
    activePostStage.appendChild(createLinkedInPreview(version));
  } else {
    const textarea = document.createElement('textarea');
    textarea.className = 'post-editor';
    textarea.value = version.formattedContent;
    textarea.addEventListener('input', () => {
      version.formattedContent = textarea.value;
      charCount.textContent = `${textarea.value.length} / 3000 chars`;
    });
    activePostStage.appendChild(textarea);
  }

  const footer = document.createElement('div');
  footer.className = 'post-stage-footer';

  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'card-footer-actions';

  const swapHookBtn = document.createElement('button');
  swapHookBtn.type = 'button';
  swapHookBtn.className = 'btn btn-ghost';
  swapHookBtn.textContent = 'Swap Hook';
  swapHookBtn.addEventListener('click', () => openHooksModal(version));

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn btn-primary';
  copyBtn.textContent = 'Copy Post';
  copyBtn.addEventListener('click', () => copyText(version.formattedContent, `Copied Version ${version.id}!`));

  actionsWrap.append(swapHookBtn, copyBtn);
  footer.append(charCount, actionsWrap);
  activePostStage.appendChild(footer);
}

function renderResults(data) {
  (data.versions || []).forEach((v) => {
    if (v.formattedContent === undefined) v.formattedContent = formatLinkedInBold(v.content);
  });

  if (!selectedVersionId || !(data.versions || []).some((v) => v.id === selectedVersionId)) {
    selectedVersionId = data.recommendedId || data.versions?.[0]?.id;
  }

  analysisBar.innerHTML = '';
  const tag = document.createElement('span');
  tag.className = 'topic-tag';
  tag.textContent = data.analysis?.topicType || 'Post Analysis';
  const takeaway = document.createElement('span');
  takeaway.textContent = data.analysis?.keyTakeaway || '';
  analysisBar.append(tag, takeaway);

  const recVersion = (data.versions || []).find((v) => v.id === data.recommendedId);
  const recName = recVersion ? `Version ${recVersion.id}: ${recVersion.styleName}` : `Version ${data.recommendedId}`;
  recommendationBanner.innerHTML = '';
  const recTitle = document.createElement('strong');
  recTitle.textContent = `⭐ Recommended Best Pick: ${recName}`;
  const recDesc = document.createElement('span');
  recDesc.textContent = data.recommendationReason || '';
  recommendationBanner.append(recTitle, recDesc);

  renderVersionTabs(data);
  renderActivePost(data);

  if (data.firstComment && data.firstComment.trim()) {
    firstCommentText.value = data.firstComment.trim();
    firstCommentCard.classList.remove('hidden');
  } else {
    firstCommentText.value = '';
    firstCommentCard.classList.add('hidden');
  }
}

/* Hook Swapper */
function replaceOpeningHook(fullText, newHook) {
  const normalized = (fullText || '').trim();
  const splitIdx = normalized.indexOf('\n\n');
  if (splitIdx === -1) {
    const firstLineEnd = normalized.indexOf('\n');
    if (firstLineEnd === -1) return newHook;
    return `${newHook}\n\n${normalized.slice(firstLineEnd + 1).trimStart()}`;
  }
  return `${newHook}\n\n${normalized.slice(splitIdx + 2).trimStart()}`;
}

async function fetchHooksForVersion(version) {
  hooksList.innerHTML = '';
  hooksError.classList.add('hidden');
  hooksLoading.classList.remove('hidden');
  moreHooksBtn.disabled = true;

  try {
    const res = await fetch('/api/hooks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postContent: version.formattedContent,
        rawInfo: rawInfoEl.value,
        apiKey: apiKeyEl.value
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate hooks.');

    (data.hooks || []).forEach((rawHook) => {
      const formattedHook = formatLinkedInBold(rawHook.trim());
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hook-option';
      btn.textContent = formattedHook;
      btn.addEventListener('click', () => {
        version.formattedContent = replaceOpeningHook(version.formattedContent, formattedHook);
        renderActivePost(currentResult);
        hooksModal.classList.add('hidden');
        showToast(`Updated hook on Version ${version.id}!`);
      });
      hooksList.appendChild(btn);
    });
  } catch (err) {
    hooksError.textContent = err.message;
    hooksError.classList.remove('hidden');
  } finally {
    hooksLoading.classList.add('hidden');
    moreHooksBtn.disabled = false;
  }
}

function openHooksModal(version) {
  activeHookVersion = version;
  hooksModal.classList.remove('hidden');
  fetchHooksForVersion(version);
}

closeHooksBtn.addEventListener('click', () => hooksModal.classList.add('hidden'));
cancelHooksBtn.addEventListener('click', () => hooksModal.classList.add('hidden'));
hooksModal.addEventListener('click', (e) => {
  if (e.target === hooksModal) hooksModal.classList.add('hidden');
});
moreHooksBtn.addEventListener('click', () => {
  if (activeHookVersion) fetchHooksForVersion(activeHookVersion);
});

copyCommentBtn.addEventListener('click', () => {
  copyText(firstCommentText.value, 'Copied First Comment!');
});

async function runGeneration({ isRegen = false } = {}) {
  clearError();
  setLoading(true, isRegen);

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rawInfo: rawInfoEl.value,
        links: linksEl.value,
        audience: audienceEl.value,
        goal: goalEl.value,
        apiKey: apiKeyEl.value,
        length: isRegen ? lengthSelect.value : '',
        feedback: isRegen ? feedbackInput.value : '',
        images: attachedImages.map(({ mimeType, data }) => ({ mimeType, data }))
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');

    currentResult = data;
    selectedVersionId = data.recommendedId || data.versions?.[0]?.id;
    navResultsBtn.disabled = false;
    renderResults(currentResult);
    showStep('results');

    saveToHistory({
      createdAt: Date.now(),
      rawInfo: rawInfoEl.value,
      links: linksEl.value,
      audience: audienceEl.value,
      goal: goalEl.value,
      data
    });
    showToast(isRegen ? 'Generated 3 fresh versions!' : 'Top 3 posts ready!');
  } catch (err) {
    showError(err.message);
  } finally {
    setLoading(false, isRegen);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  await runGeneration({ isRegen: false });
});

regenerateBtn.addEventListener('click', async () => {
  await runGeneration({ isRegen: true });
});

rawInfoEl.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    form.requestSubmit();
  }
});

checkHealth();
updateHistoryBadge();
