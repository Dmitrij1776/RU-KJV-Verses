# RU-KJV-Verses

This repository provides both a browser extension and a standalone website script for bilingual Russian BKI 2025 / English KJV 1769 Scripture previews.

## Integrating Scripture previews into a website

If a website owner asks to install RU-KJV-Verses on their site, use the compiled `website.js`, not the browser extension. The [website integration guide](docs/website-installation.md) has the complete installation, configuration, and verification steps in Russian and English.

Quick path: copy the compiled `website.js` from the chosen repository revision to a public asset directory of the target website, then load it once in the shared HTML layout:

```html
<script defer src="/assets/ru-kjv-verses.js" data-kjv-data-base="https://kingjames.ru/data/"></script>
```

The example assumes the local copy is named `ru-kjv-verses.js`. Adjust the asset URL to the site's actual public base path. The data source must be readable by the browser. Do not copy the full Bible text into a website repository or assume the code license grants rights to redistribute the Russian translation.

Test valid Russian and English references, an invalid reference, the light/dark theme, and the absence of verse requests before hovering. Keep existing content, styling, and security settings intact. If the site already includes a verse preview feature, avoid loading two copies. See the guide for safe CSP configuration and troubleshooting.

## Working in this repository

- `src/website.js`: website entry point; `website.js`: compiled JavaScript (do not hand-edit).
- `src/preview.js`, `src/target.js`, `src/match.js`, `src/card.js`: shared preview code.
- `extension/`: packaged browser extension. Browser APIs are not required for the website script.
- Build and verify: Node.js 22.18+, `npm ci`, `npm test`. Browser tests: `npm run test:browser` after installing Playwright browsers.
- Preserve the author's [license](LICENSE) and [copyright notice](extension/NOTICE.txt).
