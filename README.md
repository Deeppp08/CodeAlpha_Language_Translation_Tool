# LinguaAI — Language Translation Tool

A modern, responsive, AI-inspired language translation web application built for the **CodeAlpha Artificial Intelligence Internship** using pure **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** with zero frameworks or build tools.

## Features

- **Modern SaaS Interface:** Clean gradient backdrop, crisp elevated cards, subtle shadows, smooth transitions, and a toggleable **Light / Dark theme** (persisted in `localStorage`).
- **Dual Translation Panels:** Side-by-side Source and Target panels on desktop that stack cleanly on tablet and mobile, with the **Swap Languages** button centered between them.
- **21 Languages:** Curated global and Indian language pairs (English, Hindi, Gujarati, Spanish, French, German, Japanese, Chinese, Arabic, Portuguese, Russian, Korean, Italian, Bengali, Punjabi, Tamil, Telugu, Marathi, Urdu, Dutch, Turkish) with default **English → Hindi** selection and duplicate-language prevention.
- **Real-Time Translation:** Powered by the **MyMemory Translation API** with request timeout protection, `AbortController` cancellation, HTTP & API-level status checks, and same-language short-circuiting.
- **Character & UTF-8 Byte Counter:** Live character counter (`0 / 500`) plus a warning badge when multibyte scripts approach the 500-byte API request limit.
- **One-Click Copy:** Uses `navigator.clipboard.writeText()` with a graceful fallback for local `file://` usage and visual `Copied!` feedback.
- **Text-to-Speech (TTS):** Built-in **Web Speech API** pronunciation for both source and translated text, with intelligent voice matching and stop/replay toggle.
- **Translation History:** Automatically saves the last **10 successful translations** in `localStorage` with language pair badges, relative timestamps, one-click **Reuse**, and **Clear History**.
- **Typed Toast Notifications:** Non-blocking success, error, and info toast alerts for copy actions, completed translations, history actions, and errors.
- **Keyboard Friendly:** Press `Ctrl + Enter` (or `Cmd + Enter` on macOS) inside the source box to translate immediately.

## Folder Structure

```text
language-translator/
├── index.html   # Semantic HTML5 markup (zero inline CSS/JS)
├── style.css    # CSS3 design tokens, themes, animations & responsive grid
├── script.js    # Modular ES6+ UI logic, MyMemory API, Clipboard & Web Speech
└── README.md    # Documentation & setup instructions
```

## How to Run

No installation or build step is required.

### Option 1: Open directly in a browser
Double-click `language-translator/index.html` or open it with Chrome, Edge, or Firefox.

### Option 2: VS Code Live Server (Recommended)
1. Open the `CodeAlpha_Language_Translation_Tool` folder in VS Code.
2. Install the **Live Server** extension if you don't already have it.
3. Right-click `language-translator/index.html` → **Open with Live Server**.

### Option 3: Quick local HTTP server (Python)
```bash
cd language-translator
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.

## API & Browser Notes

- **MyMemory Free Tier:** Anonymous requests are limited to ~5,000 characters/day and **500 UTF-8 bytes per request**. Non-Latin scripts (such as Hindi, Arabic, or Chinese) use 2–4 bytes per character.
- **Privacy:** Entered text is sent over HTTPS directly to the public MyMemory API endpoint. Avoid translating sensitive or confidential data.
- **Web Speech API:** Voice availability depends on your browser and operating system. If no native voice is installed for a selected language, the browser falls back to its default voice and displays a notice.
