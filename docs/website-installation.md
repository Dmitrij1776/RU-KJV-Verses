# Подсказки со стихами на вашем сайте / Website integration

RU-KJV-Verses распознает библейские ссылки в тексте и показывает рядом карточки с БКИ 2025 и KJV 1769. Расширение браузера для посетителей сайта не требуется.

## Быстрая установка

1. Скачайте собранный файл [website.js](../website.js) из репозитория (кнопка Raw или Download raw file). Для воспроизводимой установки выберите конкретный коммит, содержащий эту инструкцию и поддержку `data-kjv-data-base`. Не используйте HTML-страницу GitHub вместо JavaScript.
2. Сохраните файл в публичной папке своего сайта, например `assets/ru-kjv-verses.js`. Сохраните также файлы [LICENSE](../LICENSE) и [NOTICE.txt](../extension/NOTICE.txt) при распространении кода.
3. Однократно добавьте тег в общий HTML-шаблон сайта, перед `</body>` или в `<head>`:

```html
<script defer src="/assets/ru-kjv-verses.js"
        data-kjv-data-base="https://kingjames.ru/data/"></script>
```

Измените `src`, если сайт обслуживается из подпапки или использует другой каталог статических ресурсов. Это обычный скрипт, не ES-модуль. Не вставляйте его несколько раз при переходах внутри SPA.

Для установки через Git можно скопировать только готовый файл из клона репозитория (сохраните уведомления об авторских правах). Сборка не требуется. Если нужен собственный билд: Node.js >= 22.18, `npm ci`, `npm run build`; выходной файл находится в корне репозитория.

### Где разместить тег

- Обычный HTML: общий шаблон страниц.
- React / Vite: `public/assets/ru-kjv-verses.js` и тег в `index.html`. Учтите базовый путь при публикации в подпапке.
- Next.js: файл в `public/assets/`, однократное подключение в корневом layout через Script с атрибутом `data-kjv-data-base` (обычный скрипт, например strategy="afterInteractive"). Учтите `basePath`.
- WordPress: файл в дочерней теме или собственном плагине, подключение через `wp_enqueue_script` с атрибутом `data-kjv-data-base` на сгенерированном теге. Не редактируйте стороннюю тему или ядро.
- GitHub Pages: разместите файл вместе с остальными статическими ресурсами; на сайте проекта используйте путь с префиксом репозитория или подходящий относительный URL.

### Данные, сеть и права

`data-kjv-data-base` задает базовый URL данных. Рекомендуемый источник для подключения к KingJames.ru использует HTTPS и CORS. При наведении на корректную ссылку скрипт получает JSON конкретной книги из `books-ru/<OSIS>.json` и `books-lite/<OSIS>.json`, например `Gen.json` или `John.json`. До наведения (или фокуса клавиатурой на подходящей ссылке) текст для карточек не загружается. Для повторных ссылок в той же книге запросы используются повторно; другая книга может потребовать загрузки новых файлов. При внешнем источнике запросы идут без cookies и Referer; сервер видит технические данные запроса, включая Origin и выбранную книгу, но скрипт не передает текст читаемой страницы.

Если на сайте установлена политика CSP, разрешите только нужный источник в `connect-src` (для примера выше это `https://kingjames.ru`), а локальный JS обслуживайте в рамках существующей `script-src`. Не отключайте CSP и не добавляйте широкие разрешения вроде `*` или `unsafe-inline` ради установки. Если внешние запросы запрещены, согласуйте иной источник с владельцем сайта.

Для собственного разрешенного набора данных можно указать URL того же формата. JSON содержит `chapters` (массив глав), каждая глава содержит строки стихов в виде `[verseNumber, text, paragraphFlag, italicSpans, ...]`, где `italicSpans` является массивом пар позиций начала и конца курсивов. Имена книг и нумерация стихов должны согласовываться с БКИ/KJV. Для существующего KingJames.ru совместимое поведение без атрибута сохранено: запросы идут на `/data/` текущего сайта, включая специальные ссылки читателя.

Лицензия Apache-2.0 относится к программному коду. Права на русский перевод принадлежат Обществу Библейских Верующих. Подключение подсказок не означает разрешения на переиздание или распространение файлов перевода. Не выгружайте весь русский текст и не добавляйте его копию в сторонний репозиторий без необходимых прав.

### Проверка

На тестовой странице разместите, например:

```html
<p>Читайте Ген. 1:1, 1 Кор 1:1 и John 3:16–18.</p>
<p>Несуществующий стих: John 3:99.</p>
```

- Откройте страницу в современном браузере без включенного RU-KJV-Verses. В DevTools убедитесь, что файл JS загрузился, а запросов к книгам еще нет.
- Наведите мышь на действительные ссылки: должны открываться карточки на двух языках, в том числе диапазон стихов. Стрелка ведет к соответствующему стиху на KingJames.ru.
- Проверьте, что недействительная ссылка не создает карточку, Escape закрывает ее, повторное наведение работает, темная тема определяется настройками устройства.
- Проверьте консоль, CORS и CSP; не должно быть ошибок. Убедитесь, что существующие ссылки и оформление сайта не изменились.
- Сенсорное наведение не поддерживается; скрипт не перехватывает обычные нажатия на текст.
- Для удаления достаточно убрать тег из общего шаблона и локальный файл, если он больше не используется.

Если установка выполняется ИИ-агентом, сначала найдите общий шаблон и публичный каталог целевого сайта. Вносите минимальные изменения только в проект, для которого владелец запросил установку. Используйте предпросмотр или локальный сервер, не публикуйте сайт без соответствующего разрешения. Если данных, доступа или разрешений не хватает, сообщите о конкретном препятствии.

---

## English

Use the repository's compiled [website.js](../website.js) (download raw JavaScript from a fixed revision containing this guide), copy it to the target site's public assets as `ru-kjv-verses.js`, preserve [LICENSE](../LICENSE) and [NOTICE.txt](../extension/NOTICE.txt), and add once to the shared page layout:

```html
<script defer src="/assets/ru-kjv-verses.js"
        data-kjv-data-base="https://kingjames.ru/data/"></script>
```

Adjust the script path for the real deployment base path, including GitHub Pages project subdirectories. This is a classic script, not a module or browser extension. No npm dependencies are needed when using the compiled file. The website script works with static HTML, WordPress, React/Vite, Next.js and other sites that permit custom JavaScript. For SPA layouts, mount it once, not on every route change.

The optional data-base attribute points to a compatible JSON data source with `books-ru/<OSIS>.json` and `books-lite/<OSIS>.json` under that URL. Each response contains `chapters`, with verse rows `[verseNumber, text, paragraphFlag, italicSpans, ...]`. Without the attribute, the original KingJames.ru reader integration uses same-origin `/data/`. Verify cross-origin access for the chosen data source. If CSP is enabled, permit only the necessary data origin in `connect-src` without weakening existing policy. Do not mirror the Russian Bible files without the appropriate rights: Apache-2.0 covers code, not the translation.

Verse data is requested only after a valid reference is hovered/focused. External requests omit credentials and referrers; the data server still receives the request origin and selected book. The script does not send page text. Verify on a local/preview page with `Ген. 1:1`, `1 Cor 1:1`, `John 3:16–18`, and invalid `John 3:99`. Check bilingual previews, range, theme, Escape, opening the verse on KingJames.ru, no book requests before hover, and no console errors. Disable the browser extension while testing to avoid duplicate previews. Touch hover is not supported. Remove the script tag to uninstall.
