/* ==========================================================================
   LinguaAI — Frontend UI Controller & API Services
   Stack: Vanilla JS (ES6+), MyMemory Translation API, Web Speech API
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Configuration & Language Registry (Single Source of Truth)
     ------------------------------------------------------------------------ */
  const CONFIG = {
    API_BASE_URL: 'https://api.mymemory.translated.net/get',
    DEFAULT_SOURCE_LANG: 'en-GB',
    DEFAULT_TARGET_LANG: 'hi-IN',
    MAX_CHARS: 500,
    MAX_UTF8_BYTES: 500,
    MAX_HISTORY_ITEMS: 10,
    REQUEST_TIMEOUT_MS: 12000,
    TOAST_DURATION_MS: 2800,
    COPY_FEEDBACK_MS: 2000,
    STORAGE_KEYS: {
      THEME: 'linguaai_theme',
      SOURCE_LANG: 'linguaai_source_lang',
      TARGET_LANG: 'linguaai_target_lang',
      HISTORY: 'linguaai_history',
    },
  };

  // Curated 21 commonly used languages with BCP-47 codes compatible with
  // both MyMemory Translation API and the Web Speech API.
  const LANGUAGES = [
    { code: 'en-GB', name: 'English' },
    { code: 'hi-IN', name: 'Hindi' },
    { code: 'gu-IN', name: 'Gujarati' },
    { code: 'es-ES', name: 'Spanish' },
    { code: 'fr-FR', name: 'French' },
    { code: 'de-DE', name: 'German' },
    { code: 'ja-JP', name: 'Japanese' },
    { code: 'zh-CN', name: 'Chinese (Simplified)' },
    { code: 'ar-SA', name: 'Arabic' },
    { code: 'pt-PT', name: 'Portuguese' },
    { code: 'ru-RU', name: 'Russian' },
    { code: 'ko-KR', name: 'Korean' },
    { code: 'it-IT', name: 'Italian' },
    { code: 'bn-IN', name: 'Bengali' },
    { code: 'pa-IN', name: 'Punjabi' },
    { code: 'ta-IN', name: 'Tamil' },
    { code: 'te-IN', name: 'Telugu' },
    { code: 'mr-IN', name: 'Marathi' },
    { code: 'ur-PK', name: 'Urdu' },
    { code: 'nl-NL', name: 'Dutch' },
    { code: 'tr-TR', name: 'Turkish' },
  ];

  /* ------------------------------------------------------------------------
     2. DOM Element Cache
     ------------------------------------------------------------------------ */
  const el = {
    root: document.documentElement,
    themeToggle: document.getElementById('theme-toggle'),
    errorBanner: document.getElementById('error-banner'),
    errorTitle: document.getElementById('error-title'),
    errorMessage: document.getElementById('error-message'),
    errorDismissBtn: document.getElementById('error-dismiss-btn'),

    sourceLang: document.getElementById('source-lang'),
    targetLang: document.getElementById('target-lang'),
    sourceText: document.getElementById('source-text'),
    clearBtn: document.getElementById('clear-btn'),
    sourceSpeakBtn: document.getElementById('source-speak-btn'),
    charCounterGroup: document.getElementById('char-counter'),
    charCurrent: document.getElementById('char-current'),
    byteWarning: document.getElementById('byte-warning'),

    swapBtn: document.getElementById('swap-btn'),
    translateBtn: document.getElementById('translate-btn'),
    translateBtnLabel: document.getElementById('translate-btn-label'),
    translateIcon: document.getElementById('translate-icon'),
    translateSpinner: document.getElementById('translate-spinner'),

    outputStatus: document.getElementById('output-status'),
    outputPlaceholder: document.getElementById('output-placeholder'),
    loadingSkeleton: document.getElementById('loading-skeleton'),
    outputText: document.getElementById('output-text'),
    outputCount: document.getElementById('output-count'),
    targetSpeakBtn: document.getElementById('target-speak-btn'),
    copyBtn: document.getElementById('copy-btn'),
    copyIcon: document.querySelector('#copy-btn .icon-copy'),
    checkIcon: document.querySelector('#copy-btn .icon-check'),
    copyLabel: document.querySelector('#copy-btn .btn-label'),

    historyCount: document.getElementById('history-count'),
    historyEmpty: document.getElementById('history-empty'),
    historyList: document.getElementById('history-list'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),

    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message'),
  };

  /* ------------------------------------------------------------------------
     3. Application State
     ------------------------------------------------------------------------ */
  const state = {
    isLoading: false,
    translatedText: '',
    prevSourceLang: CONFIG.DEFAULT_SOURCE_LANG,
    prevTargetLang: CONFIG.DEFAULT_TARGET_LANG,
    activeController: null,
    activeSpeechTarget: null, // 'source' | 'target' | null
    voices: [],
    history: [],
    toastTimer: null,
    copyTimer: null,
    speechSupported: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  };

  const textEncoder = new TextEncoder();

  /* ------------------------------------------------------------------------
     4. Helper Utilities
     ------------------------------------------------------------------------ */
  function getUtf8ByteLength(str) {
    return textEncoder.encode(str).length;
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors (e.g., private mode quota restrictions)
    }
  }

  function getLanguageName(code) {
    const match = LANGUAGES.find((lang) => lang.code === code);
    return match ? match.name : code;
  }

  function isValidLanguageCode(code) {
    return LANGUAGES.some((lang) => lang.code === code);
  }

  /* ------------------------------------------------------------------------
     5. UI Feedback Controllers (Toast, Error, Status, Loading)
     ------------------------------------------------------------------------ */
  function showToast(message, variant = 'info') {
    clearTimeout(state.toastTimer);
    el.toastMessage.textContent = message;
    el.toast.classList.remove('is-hidden', 'toast-success', 'toast-error', 'toast-info');
    const safeVariant = ['success', 'error', 'info'].includes(variant) ? variant : 'info';
    el.toast.classList.add(`toast-${safeVariant}`);

    state.toastTimer = window.setTimeout(() => {
      el.toast.classList.add('is-hidden');
    }, CONFIG.TOAST_DURATION_MS);
  }

  function showError(title, message, notifyToast = true) {
    el.errorTitle.textContent = title;
    el.errorMessage.textContent = message;
    el.errorBanner.classList.remove('is-hidden');
    if (notifyToast) {
      showToast(`${title}: ${message}`, 'error');
    }
  }

  function hideError() {
    el.errorBanner.classList.add('is-hidden');
  }

  function setOutputStatus(text, variant = 'idle') {
    el.outputStatus.textContent = text;
    el.outputStatus.classList.remove('is-loading', 'is-success', 'is-error');
    if (variant !== 'idle') {
      el.outputStatus.classList.add(`is-${variant}`);
    }
  }

  function setLoadingState(loading) {
    state.isLoading = loading;
    el.translateBtn.disabled = loading;
    el.translateSpinner.classList.toggle('is-hidden', !loading);
    el.translateIcon.classList.toggle('is-hidden', loading);
    el.translateBtnLabel.textContent = loading ? 'Translating...' : 'Translate';

    el.loadingSkeleton.classList.toggle('is-hidden', !loading);

    if (loading) {
      clearTimeout(state.copyTimer);
      resetCopyButton();
      el.outputPlaceholder.classList.add('is-hidden');
      el.outputText.classList.add('is-hidden');
      el.copyBtn.disabled = true;
      el.targetSpeakBtn.disabled = true;
      setOutputStatus('Translating...', 'loading');
    }
  }

  function renderOutput(text, statusLabel = 'Translated') {
    state.translatedText = text;
    el.loadingSkeleton.classList.add('is-hidden');
    clearTimeout(state.copyTimer);
    resetCopyButton();

    if (text) {
      el.outputText.textContent = text;
      el.outputText.classList.remove('is-hidden');
      el.outputPlaceholder.classList.add('is-hidden');
      el.outputCount.textContent = `${text.length} ${text.length === 1 ? 'char' : 'chars'}`;
      el.copyBtn.disabled = false;
      el.targetSpeakBtn.disabled = !state.speechSupported;
      setOutputStatus(statusLabel, 'success');
    } else {
      el.outputText.textContent = '';
      el.outputText.classList.add('is-hidden');
      el.outputPlaceholder.classList.remove('is-hidden');
      el.outputCount.textContent = '0 chars';
      el.copyBtn.disabled = true;
      el.targetSpeakBtn.disabled = true;
      setOutputStatus('Ready', 'idle');
    }
  }

  function updateSourceControls() {
    const rawValue = el.sourceText.value;
    const length = rawValue.length;
    const byteLength = getUtf8ByteLength(rawValue);
    const hasText = rawValue.trim().length > 0;

    el.charCurrent.textContent = String(length);
    el.clearBtn.disabled = length === 0;
    el.sourceSpeakBtn.disabled = !hasText || !state.speechSupported;

    el.charCounterGroup.classList.toggle('is-warning', length >= 420 && length < CONFIG.MAX_CHARS);
    el.charCounterGroup.classList.toggle('is-limit', length >= CONFIG.MAX_CHARS);

    if (byteLength > CONFIG.MAX_UTF8_BYTES) {
      el.byteWarning.textContent = `${byteLength}/500 bytes (over limit)`;
      el.byteWarning.classList.remove('is-hidden');
      el.byteWarning.classList.add('is-exceeded');
    } else if (byteLength > 440) {
      el.byteWarning.textContent = `${byteLength}/500 bytes`;
      el.byteWarning.classList.remove('is-hidden', 'is-exceeded');
    } else {
      el.byteWarning.classList.add('is-hidden');
      el.byteWarning.classList.remove('is-exceeded');
    }
  }

  /* ------------------------------------------------------------------------
     6. Theme Controller
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    const resolvedTheme = theme === 'dark' ? 'dark' : 'light';
    el.root.setAttribute('data-theme', resolvedTheme);
    el.themeToggle.setAttribute(
      'aria-label',
      resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
    );
    safeStorageSet(CONFIG.STORAGE_KEYS.THEME, resolvedTheme);
  }

  function initTheme() {
    const saved = safeStorageGet(CONFIG.STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else {
      applyTheme('light');
    }
  }

  /* ------------------------------------------------------------------------
     7. Language Selector Population & Duplicate Prevention
     ------------------------------------------------------------------------ */
  function populateLanguageSelect(selectEl, selectedCode) {
    const fragment = document.createDocumentFragment();
    LANGUAGES.forEach(({ code, name }) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = name;
      if (code === selectedCode) {
        option.selected = true;
      }
      fragment.appendChild(option);
    });
    selectEl.innerHTML = '';
    selectEl.appendChild(fragment);
  }

  function syncLanguageOptions() {
    const sourceCode = el.sourceLang.value;
    const targetCode = el.targetLang.value;

    // Disable the currently selected target language inside the source dropdown
    Array.from(el.sourceLang.options).forEach((option) => {
      option.disabled = option.value === targetCode;
    });

    // Disable the currently selected source language inside the target dropdown
    Array.from(el.targetLang.options).forEach((option) => {
      option.disabled = option.value === sourceCode;
    });

    state.prevSourceLang = sourceCode;
    state.prevTargetLang = targetCode;
  }

  function getFallbackDistinctLanguage(excludedCode) {
    const fallback = LANGUAGES.find((lang) => lang.code !== excludedCode);
    return fallback ? fallback.code : CONFIG.DEFAULT_TARGET_LANG;
  }

  function persistLanguages() {
    safeStorageSet(CONFIG.STORAGE_KEYS.SOURCE_LANG, el.sourceLang.value);
    safeStorageSet(CONFIG.STORAGE_KEYS.TARGET_LANG, el.targetLang.value);
  }

  function initLanguages() {
    const savedSource = safeStorageGet(CONFIG.STORAGE_KEYS.SOURCE_LANG);
    const savedTarget = safeStorageGet(CONFIG.STORAGE_KEYS.TARGET_LANG);

    const initialSource = isValidLanguageCode(savedSource)
      ? savedSource
      : CONFIG.DEFAULT_SOURCE_LANG;
    let initialTarget = isValidLanguageCode(savedTarget)
      ? savedTarget
      : CONFIG.DEFAULT_TARGET_LANG;

    // Guarantee source and target are never identical on startup
    if (initialSource === initialTarget) {
      initialTarget =
        initialSource === CONFIG.DEFAULT_TARGET_LANG
          ? CONFIG.DEFAULT_SOURCE_LANG
          : getFallbackDistinctLanguage(initialSource);
    }

    populateLanguageSelect(el.sourceLang, initialSource);
    populateLanguageSelect(el.targetLang, initialTarget);
    syncLanguageOptions();
  }

  function handleLanguageChange(changedSide) {
    hideError();
    stopSpeech();

    const sourceCode = el.sourceLang.value;
    const targetCode = el.targetLang.value;

    // Defensive guard: if both dropdowns somehow end up equal, auto-swap
    if (sourceCode === targetCode) {
      if (changedSide === 'source') {
        el.targetLang.value =
          state.prevSourceLang !== sourceCode
            ? state.prevSourceLang
            : getFallbackDistinctLanguage(sourceCode);
      } else {
        el.sourceLang.value =
          state.prevTargetLang !== targetCode
            ? state.prevTargetLang
            : getFallbackDistinctLanguage(targetCode);
      }
      showToast('Source and target languages cannot match — updated automatically.');
    }

    syncLanguageOptions();
    persistLanguages();
  }

  /* ------------------------------------------------------------------------
     8. Translation Service (MyMemory Translation API)
     ------------------------------------------------------------------------ */
  const API_WARNING_PATTERNS = [
    /MYMEMORY WARNING/i,
    /QUERY LENGTH LIMIT EXCEEDED/i,
    /PLEASE SELECT TWO DISTINCT LANGUAGES/i,
    /INVALID LANGUAGE PAIR/i,
  ];

  function isApiWarningText(value) {
    if (typeof value !== 'string') return false;
    return API_WARNING_PATTERNS.some((pattern) => pattern.test(value));
  }

  function extractBestTranslation(data) {
    const rawPrimary =
      typeof data?.responseData?.translatedText === 'string'
        ? data.responseData.translatedText.trim()
        : '';
    const primaryMatchScore = Number(data?.responseData?.match) || 0;

    // Detect MyMemory warning strings returned with HTTP 200
    if (rawPrimary && isApiWarningText(rawPrimary)) {
      throw new Error(rawPrimary);
    }

    // Collect valid, non-empty, non-warning alternatives from data.matches
    const validMatches = Array.isArray(data?.matches)
      ? data.matches
          .filter(
            (item) =>
              item &&
              typeof item.translation === 'string' &&
              item.translation.trim().length > 0 &&
              !isApiWarningText(item.translation)
          )
          .map((item) => ({
            text: item.translation.trim(),
            match: Number(item.match) || 0,
            quality: Number(item.quality) || 0,
            usageCount: Number(item['usage-count']) || 0,
          }))
          .sort((a, b) => {
            if (b.match !== a.match) return b.match - a.match;
            if (b.quality !== a.quality) return b.quality - a.quality;
            return b.usageCount - a.usageCount;
          })
      : [];

    const bestMatch = validMatches[0] || null;

    // Prefer a strictly higher-confidence API match when responseData is lower-scored
    if (bestMatch && bestMatch.match > primaryMatchScore) {
      return bestMatch.text;
    }

    if (rawPrimary) {
      return rawPrimary;
    }

    // Fallback to the best non-empty API match if responseData.translatedText is empty
    if (bestMatch) {
      return bestMatch.text;
    }

    return '';
  }

  async function fetchTranslation(text, sourceCode, targetCode) {
    if (state.activeController) {
      state.activeController.abort();
    }

    const controller = new AbortController();
    state.activeController = controller;
    let didTimeout = false;
    const timeoutId = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, CONFIG.REQUEST_TIMEOUT_MS);

    try {
      const params = new URLSearchParams({
        q: text,
        langpair: `${sourceCode}|${targetCode}`,
      });

      const response = await fetch(`${CONFIG.API_BASE_URL}?${params.toString()}`, {
        method: 'GET',
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Too many requests. Please wait a moment and try again.');
        }
        if (response.status === 403) {
          throw new Error('Translation quota reached for today. Please try again later.');
        }
        if (response.status >= 500) {
          throw new Error('The translation service is temporarily unavailable. Please try again shortly.');
        }
        throw new Error(`Translation service responded with HTTP ${response.status}.`);
      }

      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('Received an invalid response from the translation server.');
      }

      const apiStatus = Number(data?.responseStatus);

      if (data?.quotaFinished === true || apiStatus === 429 || apiStatus === 403) {
        throw new Error('Daily free MyMemory API quota reached. Please try again later.');
      }

      if (apiStatus !== 200) {
        throw new Error(
          data?.responseDetails || 'Could not translate the provided text. Please try again.'
        );
      }

      const translated = extractBestTranslation(data);
      if (!translated) {
        throw new Error('The API returned an empty translation. Try rephrasing or choosing another pair.');
      }

      return translated;
    } catch (error) {
      if (error?.name === 'AbortError' && didTimeout) {
        const timeoutErr = new Error('The translation service took too long to respond. Please try again.');
        timeoutErr.name = 'TimeoutError';
        throw timeoutErr;
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
      if (state.activeController === controller) {
        state.activeController = null;
      }
    }
  }

  async function handleTranslate() {
    // Strictly prevent duplicate requests while a translation is already in progress
    if (state.isLoading) {
      return;
    }

    hideError();
    const rawText = el.sourceText.value.trim();

    if (!rawText) {
      showError('Nothing to translate', 'Please enter or paste some text in the source panel first.');
      el.sourceText.focus();
      return;
    }

    if (rawText.length > CONFIG.MAX_CHARS) {
      showError(
        'Character limit exceeded',
        `Please shorten your text to ${CONFIG.MAX_CHARS} characters or fewer (currently ${rawText.length}).`
      );
      return;
    }

    const byteLength = getUtf8ByteLength(rawText);
    if (byteLength > CONFIG.MAX_UTF8_BYTES) {
      showError(
        'Text exceeds API byte limit',
        `Your text is ${byteLength} UTF-8 bytes. Please shorten it to ${CONFIG.MAX_UTF8_BYTES} bytes or fewer (non-Latin scripts use more bytes per character).`
      );
      return;
    }

    const sourceCode = el.sourceLang.value;
    const targetCode = el.targetLang.value;

    if (sourceCode === targetCode) {
      renderOutput(rawText, 'Same language');
      showToast('Source and target languages are identical.');
      return;
    }

    stopSpeech();
    setLoadingState(true);

    try {
      const translated = await fetchTranslation(rawText, sourceCode, targetCode);
      setLoadingState(false);
      renderOutput(translated, 'Translated');
      addToHistory({
        sourceLang: sourceCode,
        targetLang: targetCode,
        sourceText: rawText,
        translatedText: translated,
      });
      showToast(`Translated to ${getLanguageName(targetCode)}`, 'success');
    } catch (error) {
      if (error?.name === 'AbortError') {
        // Silently ignore user-cancelled requests (e.g., Clear clicked while loading)
        return;
      }

      if (error?.name === 'TimeoutError') {
        setLoadingState(false);
        showError('Request timed out', error.message);
        setOutputStatus('Error', 'error');
        if (state.translatedText) {
          el.outputText.classList.remove('is-hidden');
          el.copyBtn.disabled = false;
          el.targetSpeakBtn.disabled = !state.speechSupported;
        } else {
          el.outputPlaceholder.classList.remove('is-hidden');
        }
        return;
      }

      setLoadingState(false);
      const isNetworkIssue =
        (error instanceof TypeError || error?.name === 'TypeError') &&
        (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(error?.message || ''));
      const friendlyMessage = isNetworkIssue
        ? 'Unable to reach the translation server. Please check your internet connection and try again.'
        : error.message || 'An unexpected error occurred while translating.';

      showError('Translation failed', friendlyMessage);
      setOutputStatus('Error', 'error');

      if (state.translatedText) {
        el.outputText.classList.remove('is-hidden');
        el.copyBtn.disabled = false;
        el.targetSpeakBtn.disabled = !state.speechSupported;
      } else {
        el.outputPlaceholder.classList.remove('is-hidden');
      }
    }
  }

  /* ------------------------------------------------------------------------
     9. Swap & Clear Handlers
     ------------------------------------------------------------------------ */
  function handleSwapLanguages() {
    if (state.isLoading) return;

    stopSpeech();
    hideError();

    // Animate swap icon
    el.swapBtn.classList.remove('is-swapping');
    void el.swapBtn.offsetWidth;
    el.swapBtn.classList.add('is-swapping');

    // Swap selected languages
    const prevSourceLang = el.sourceLang.value;
    const prevTargetLang = el.targetLang.value;
    el.sourceLang.value = prevTargetLang;
    el.targetLang.value = prevSourceLang;

    syncLanguageOptions();
    persistLanguages();

    // Swap source text and translated text appropriately:
    // - Both populated: exchange both texts
    // - Output only: move translated text into source and clear output
    // - Source only: keep source text intact (never display untranslated text as output)
    const prevSourceText = el.sourceText.value;
    const prevTargetText = state.translatedText;
    if (prevTargetText) {
      el.sourceText.value = prevTargetText;
      const cleanPrevSource = prevSourceText.trim() ? prevSourceText : '';
      renderOutput(cleanPrevSource, cleanPrevSource ? 'Swapped' : 'Ready');
    }

    updateSourceControls();
    showToast(`Swapped to ${getLanguageName(el.sourceLang.value)} → ${getLanguageName(el.targetLang.value)}`);
  }

  function handleClear() {
    stopSpeech();
    hideError();

    if (state.activeController) {
      state.activeController.abort();
      state.activeController = null;
    }

    setLoadingState(false);
    el.sourceText.value = '';
    renderOutput('');
    updateSourceControls();
    el.sourceText.focus();
  }

  /* ------------------------------------------------------------------------
     10. Clipboard Service (with file:// Fallback)
     ------------------------------------------------------------------------ */
  function resetCopyButton() {
    el.copyBtn.classList.remove('is-copied');
    el.copyIcon.classList.remove('is-hidden');
    el.checkIcon.classList.add('is-hidden');
    el.copyLabel.textContent = 'Copy';
  }

  function markCopySuccess() {
    clearTimeout(state.copyTimer);
    el.copyBtn.classList.add('is-copied');
    el.copyIcon.classList.add('is-hidden');
    el.checkIcon.classList.remove('is-hidden');
    el.copyLabel.textContent = 'Copied!';
    showToast('Translation copied to clipboard', 'success');

    state.copyTimer = window.setTimeout(resetCopyButton, CONFIG.COPY_FEEDBACK_MS);
  }

  function fallbackCopyText(text) {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.className = 'sr-only';
    document.body.appendChild(helper);
    helper.select();
    if (typeof helper.setSelectionRange === 'function') {
      try {
        helper.setSelectionRange(0, text.length);
      } catch {
        // Ignore selection range errors on unsupported inputs
      }
    }
    let success = false;
    try {
      success = document.execCommand('copy');
    } catch {
      success = false;
    }
    document.body.removeChild(helper);
    return success;
  }

  async function handleCopy() {
    const text = state.translatedText;
    if (!text) return;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        markCopySuccess();
        return;
      } catch {
        // Fall through to execCommand fallback
      }
    }

    if (fallbackCopyText(text)) {
      markCopySuccess();
    } else {
      showError('Copy failed', 'Your browser blocked clipboard access. Please select and copy the text manually.');
    }
  }

  /* ------------------------------------------------------------------------
     11. Text-to-Speech Service (Web Speech API)
     ------------------------------------------------------------------------ */
  function loadVoices() {
    if (!state.speechSupported) return;
    state.voices = window.speechSynthesis.getVoices();
  }

  function findVoiceForLang(langCode) {
    if (!state.voices.length) {
      loadVoices();
    }
    const normalized = langCode.toLowerCase();
    const baseLang = normalized.split('-')[0];

    return (
      state.voices.find((v) => v.lang.toLowerCase() === normalized) ||
      state.voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`)) ||
      state.voices.find((v) => v.lang.toLowerCase() === baseLang) ||
      null
    );
  }

  function updateSpeakButtons() {
    const sourceActive = state.activeSpeechTarget === 'source';
    const targetActive = state.activeSpeechTarget === 'target';

    el.sourceSpeakBtn.classList.toggle('is-speaking', sourceActive);
    el.sourceSpeakBtn.querySelector('.btn-label').textContent = sourceActive ? 'Stop' : 'Listen';

    el.targetSpeakBtn.classList.toggle('is-speaking', targetActive);
    el.targetSpeakBtn.querySelector('.btn-label').textContent = targetActive ? 'Stop' : 'Listen';
  }

  function stopSpeech() {
    if (!state.speechSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cancellation errors
    }
    state.activeSpeechTarget = null;
    updateSpeakButtons();
  }

  function handleSpeak(which) {
    if (!state.speechSupported) {
      showError('Speech unavailable', 'Your browser does not support the Web Speech API.');
      return;
    }

    if (state.activeSpeechTarget === which) {
      stopSpeech();
      return;
    }

    const text = which === 'source' ? el.sourceText.value.trim() : state.translatedText.trim();
    const langCode = which === 'source' ? el.sourceLang.value : el.targetLang.value;

    if (!text) return;

    stopSpeech();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langCode;
    utterance.rate = 0.96;

    const matchedVoice = findVoiceForLang(langCode);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    } else {
      showToast(`No native voice installed for ${getLanguageName(langCode)}; using default voice.`);
    }

    utterance.onstart = () => {
      state.activeSpeechTarget = which;
      updateSpeakButtons();
    };

    utterance.onend = () => {
      if (state.activeSpeechTarget === which) {
        state.activeSpeechTarget = null;
        updateSpeakButtons();
      }
    };

    utterance.onerror = (event) => {
      state.activeSpeechTarget = null;
      updateSpeakButtons();
      if (event?.error && event.error !== 'canceled' && event.error !== 'interrupted') {
        showToast('Unable to play speech audio on this device.', 'error');
      }
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      state.activeSpeechTarget = null;
      updateSpeakButtons();
      showToast('Unable to play speech audio in this browser.', 'error');
    }
  }

  /* ------------------------------------------------------------------------
     12. Translation History Service (localStorage, Last 10 Entries)
     ------------------------------------------------------------------------ */
  function formatHistoryTime(timestamp) {
    const diffMs = Date.now() - Number(timestamp || 0);
    if (!Number.isFinite(diffMs) || diffMs < 0) return 'Just now';
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(timestamp).toLocaleDateString();
  }

  function loadHistory() {
    const raw = safeStorageGet(CONFIG.STORAGE_KEYS.HISTORY);
    if (!raw) {
      state.history = [];
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        state.history = [];
        return;
      }

      state.history = parsed
        .filter(
          (item) =>
            item &&
            typeof item.sourceText === 'string' &&
            item.sourceText.trim().length > 0 &&
            typeof item.translatedText === 'string' &&
            item.translatedText.trim().length > 0 &&
            isValidLanguageCode(item.sourceLang) &&
            isValidLanguageCode(item.targetLang) &&
            item.sourceLang !== item.targetLang
        )
        .slice(0, CONFIG.MAX_HISTORY_ITEMS);
    } catch {
      state.history = [];
    }
  }

  function saveHistory() {
    safeStorageSet(CONFIG.STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
  }

  function addToHistory(entry) {
    const cleanSource = entry.sourceText.trim();
    const cleanTarget = entry.translatedText.trim();
    if (!cleanSource || !cleanTarget || entry.sourceLang === entry.targetLang) {
      return;
    }

    // Deduplicate identical (sourceLang, targetLang, sourceText) entries
    state.history = state.history.filter(
      (item) =>
        !(
          item.sourceLang === entry.sourceLang &&
          item.targetLang === entry.targetLang &&
          item.sourceText === cleanSource
        )
    );

    state.history.unshift({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      sourceLang: entry.sourceLang,
      targetLang: entry.targetLang,
      sourceText: cleanSource,
      translatedText: cleanTarget,
      timestamp: Date.now(),
    });

    if (state.history.length > CONFIG.MAX_HISTORY_ITEMS) {
      state.history = state.history.slice(0, CONFIG.MAX_HISTORY_ITEMS);
    }

    saveHistory();
    renderHistory();
  }

  function reuseHistoryEntry(entry) {
    if (state.isLoading) return;

    stopSpeech();
    hideError();

    el.sourceLang.value = entry.sourceLang;
    el.targetLang.value = entry.targetLang;
    syncLanguageOptions();
    persistLanguages();

    el.sourceText.value = entry.sourceText;
    updateSourceControls();
    renderOutput(entry.translatedText, 'From history');

    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    showToast(
      `Loaded ${getLanguageName(entry.sourceLang)} → ${getLanguageName(entry.targetLang)} from history`,
      'info'
    );
  }

  function handleClearHistory() {
    if (!state.history.length) return;
    state.history = [];
    saveHistory();
    renderHistory();
    showToast('Translation history cleared', 'info');
  }

  function renderHistory() {
    const count = state.history.length;
    el.historyCount.textContent = `${count} / ${CONFIG.MAX_HISTORY_ITEMS}`;
    el.clearHistoryBtn.disabled = count === 0;
    el.historyEmpty.classList.toggle('is-hidden', count > 0);
    el.historyList.classList.toggle('is-hidden', count === 0);

    el.historyList.innerHTML = '';
    if (count === 0) return;

    const fragment = document.createDocumentFragment();
    state.history.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const topRow = document.createElement('div');
      topRow.className = 'history-item-top';

      const pairBadge = document.createElement('span');
      pairBadge.className = 'history-pair';
      pairBadge.textContent = `${getLanguageName(entry.sourceLang)} → ${getLanguageName(entry.targetLang)}`;

      const timeLabel = document.createElement('span');
      timeLabel.className = 'history-time';
      timeLabel.textContent = formatHistoryTime(entry.timestamp);

      topRow.appendChild(pairBadge);
      topRow.appendChild(timeLabel);

      const textsWrap = document.createElement('div');
      textsWrap.className = 'history-texts';

      const sourceP = document.createElement('p');
      sourceP.className = 'history-source';
      sourceP.textContent = entry.sourceText;

      const targetP = document.createElement('p');
      targetP.className = 'history-target';
      targetP.textContent = entry.translatedText;

      textsWrap.appendChild(sourceP);
      textsWrap.appendChild(targetP);

      const actionsRow = document.createElement('div');
      actionsRow.className = 'history-item-actions';

      const reuseBtn = document.createElement('button');
      reuseBtn.type = 'button';
      reuseBtn.className = 'history-reuse-btn';
      reuseBtn.textContent = 'Reuse';
      reuseBtn.setAttribute(
        'aria-label',
        `Reuse ${getLanguageName(entry.sourceLang)} to ${getLanguageName(entry.targetLang)} translation`
      );
      reuseBtn.addEventListener('click', () => reuseHistoryEntry(entry));

      actionsRow.appendChild(reuseBtn);

      li.appendChild(topRow);
      li.appendChild(textsWrap);
      li.appendChild(actionsRow);
      fragment.appendChild(li);
    });

    el.historyList.appendChild(fragment);
  }

  /* ------------------------------------------------------------------------
     13. Event Listeners & Initialization
     ------------------------------------------------------------------------ */
  function bindEvents() {
    el.themeToggle.addEventListener('click', () => {
      const current = el.root.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    el.errorDismissBtn.addEventListener('click', hideError);

    el.sourceLang.addEventListener('change', () => handleLanguageChange('source'));
    el.targetLang.addEventListener('change', () => handleLanguageChange('target'));

    el.sourceText.addEventListener('input', () => {
      hideError();
      updateSourceControls();
    });

    el.sourceText.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        handleTranslate();
      }
    });

    el.swapBtn.addEventListener('click', handleSwapLanguages);
    el.translateBtn.addEventListener('click', handleTranslate);
    el.clearBtn.addEventListener('click', handleClear);
    el.copyBtn.addEventListener('click', handleCopy);
    el.sourceSpeakBtn.addEventListener('click', () => handleSpeak('source'));
    el.targetSpeakBtn.addEventListener('click', () => handleSpeak('target'));
    el.clearHistoryBtn.addEventListener('click', handleClearHistory);

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('beforeunload', stopSpeech);
    }

    if (state.speechSupported) {
      loadVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    } else {
      el.sourceSpeakBtn.title = 'Text-to-speech not supported in this browser';
      el.targetSpeakBtn.title = 'Text-to-speech not supported in this browser';
    }
  }

  function init() {
    initTheme();
    initLanguages();
    loadHistory();
    renderHistory();
    updateSourceControls();
    bindEvents();
  }

  init();
})();
