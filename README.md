# LinguaAI — Language Translation Tool

**[Open the live demo](https://deeppp08.github.io/CodeAlpha_Language_Translation_Tool/)** · [Screenshots](#screenshots) · [Run locally](#run-locally) · [Supported languages](#supported-languages) · [MIT License](LICENSE)

LinguaAI translates short passages between 21 languages using the MyMemory Translation API. You can listen to the original and translated text, copy the result, and revisit your last 10 translations.

Built by [Deep Pal](https://github.com/Deeppp08) for the **CodeAlpha Artificial Intelligence Internship** using HTML5, CSS3, and vanilla JavaScript.

## Screenshots

| Dark mode · English → Hindi | Light mode · English → Gujarati |
| :---: | :---: |
| [![LinguaAI in dark mode showing the Hindi translation of a question about the nearest railway station](screenshots/linguaai-dark.jpg)](screenshots/linguaai-dark.jpg) | [![LinguaAI in light mode showing the Gujarati translation and both results in Recent Translations](screenshots/linguaai-light-gujarati.jpg)](screenshots/linguaai-light-gujarati.jpg) |

Select either screenshot to view it at full size.

## Try it in a minute

1. Open the [live demo](https://deeppp08.github.io/CodeAlpha_Language_Translation_Tool/) and keep the default **English → Hindi** selection.
2. Enter `Where is the nearest railway station?` and click **Translate**. You can also press `Ctrl + Enter` on Windows or Linux, or `Cmd + Enter` on macOS.
3. Select **Listen** under the Hindi result to hear it aloud, or **Copy** to paste it into another app.
4. Change the target language to **Gujarati** and translate again. Open **Recent Translations** and select **Reuse** to return to the Hindi translation.

## Features

| Feature | How it works |
| --- | --- |
| Language selection | Choose two different languages or swap the translation direction in one click. |
| Input length | A live character counter and a separate UTF-8 byte warning help you stay within the API limit. |
| Voice playback | Listen to either panel and stop or replay speech using the browser’s Web Speech API. |
| Translation history | Reuse the 10 most recent successful translations or remove them with **Clear History**. |
| Responsive layout | The panels sit side by side on larger screens and stack on smaller screens. The browser remembers your light or dark theme. |
| Request feedback | Status messages show when translation is in progress, a request times out, or the service returns an error. |

## Supported languages

Arabic, Bengali, Chinese, Dutch, English, French, German, Gujarati, Hindi, Italian, Japanese, Korean, Marathi, Portuguese, Punjabi, Russian, Spanish, Tamil, Telugu, Turkish, and Urdu.

## Run locally

No package installation, build step, or API key is required. Translation needs an internet connection.

### Option 1 — Open the HTML file

Download and extract the repository, then open `index.html` in a browser. If clipboard access is restricted for local files, use the local server option below.

### Option 2 — Start a local server

If you have Git and Python 3 installed, run the following commands in a terminal. If you already have a copy, open the repository folder in your terminal and run only the last command.

```bash
git clone https://github.com/Deeppp08/CodeAlpha_Language_Translation_Tool.git
cd CodeAlpha_Language_Translation_Tool
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000>. If your system uses `python3` or `py`, substitute that command for `python`. Press `Ctrl + C` in the terminal to stop the server.

If you use VS Code with **Live Server**, open the repository folder, right-click `index.html`, and select **Open with Live Server**.

## How translation works

The browser sends an HTTPS request to MyMemory using `fetch()`. The `q` parameter contains the input text, and `langpair` specifies the translation direction. For example, `en|hi` means English to Hindi.

```http
GET https://api.mymemory.translated.net/get?q=Hello&langpair=en%7Chi
```

JavaScript checks the HTTP and API response statuses, reads `responseData.translatedText`, and displays the result in the target panel. An `AbortController` cancels requests that take too long.

### Usage limits and privacy

- **Request size** — MyMemory accepts up to [500 UTF-8 bytes of input per request](https://mymemory.translated.net/doc/spec.php). For example, `Hello` takes 5 bytes and `नमस्ते` takes 18 bytes. If the byte warning appears, split the passage into shorter sentences.
- **Daily quota** — MyMemory allows [5,000 characters per day for anonymous use](https://mymemory.translated.net/doc/usagelimits.php).
- **Privacy** — Text submitted for translation goes to MyMemory. Avoid entering passwords or confidential information. The browser saves recent translations and your theme in `localStorage`. On a shared device, use **Clear History** to remove saved translations from that browser.
- **Speech support** — Available voices depend on the browser and operating system. If a matching voice is unavailable, the browser may use its default voice.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Translation panels, language selectors, controls, and history |
| [style.css](style.css) | Responsive layout, light and dark themes, and transitions |
| [script.js](script.js) | Translation requests, input validation, speech, clipboard, and local storage |
| [screenshots/](screenshots/) | Light and dark mode previews from the live demo |
| [README.md](README.md) | Usage and setup instructions |
| [LICENSE](LICENSE) | MIT License |

## License

LinguaAI is released under the [MIT License](LICENSE).
