import { address, url } from './match.js'

const css = `
  section {
    --paper: #fffefa; --ink: #23221f; --sub: #686660; --line: #e5e2db; --hover: #efede6;
    color-scheme: light; background: var(--paper); color: var(--ink);
    box-sizing: border-box; width: min(386px, 100vw - 24px);
    border: 1px solid var(--line); border-radius: 15px;
    box-shadow: 0 12px 38px #19171320, 0 2px 6px #19171312;
    text-align: left; direction: ltr; overflow-wrap: anywhere;
    font: 16px/1.48 Georgia, "Times New Roman", serif;
  }
  @media (prefers-color-scheme: dark) {
    section {
      color-scheme: dark; --paper: #242422; --ink: #f5f3ed; --sub: #b7b6af;
      --line: #42423f; --hover: #393937; box-shadow: 0 12px 38px #0005;
    }
  }
  header { display: flex; align-items: center; justify-content: space-between;
    padding: 9px 10px 6px 18px; font: 600 13px/1.4 system-ui, sans-serif; }
  a { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 8px;
    color: var(--sub); text-decoration: none; font: 19px/1 system-ui, sans-serif; }
  a:hover, a:focus-visible { background: var(--hover); color: var(--ink); }
  article { padding: 0 18px 17px; max-height: min(51vh, 408px); overflow: auto;
    overscroll-behavior: contain; user-select: text; -webkit-user-select: text; }
  p { margin: 0; white-space: pre-line; font-size: 17px; }
  p + p { margin-top: 11px; padding-top: 10px; border-top: 1px solid var(--line);
    font-size: 14px; color: var(--sub); }
  sup { font: 600 10px system-ui, sans-serif; margin-right: 4px; color: var(--sub); }
`

function element(tag, text) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  return node
}

function paragraph(rows, language) {
  const p = element('p')
  p.lang = language
  for (const pair of rows) {
    const { verse, text, italicSpans } = pair[language]
    if (p.childNodes.length) p.append(' ')
    if (rows.length > 1) p.append(element('sup', String(verse)))
    let cursor = 0
    for (const [from, to] of italicSpans) {
      p.append(text.slice(cursor, from), element('i', text.slice(from, to)))
      cursor = to
    }
    p.append(text.slice(cursor))
  }
  return p
}

export function showCard(ref, rows, { x, y }) {
  const host = element('div')
  host.dataset.kjvPreview = ''
  host.lang = 'ru'
  host.style.cssText = 'all: initial !important; position: fixed !important; z-index: 2147483647 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; width: max-content !important; height: max-content !important; inset: auto !important;'
  const shadow = host.attachShadow({ mode: 'open' })
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  shadow.adoptedStyleSheets = [sheet]
  const section = element('section')
  const header = element('header', address(ref))
  const link = element('a', '↗')
  link.href = url(ref)
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.setAttribute('aria-label', 'Открыть ' + address(ref) + ' на kingjames.ru в новой вкладке')
  header.append(link)
  const body = element('article')
  body.append(paragraph(rows, 'ru'), paragraph(rows, 'en'))
  section.append(header, body)
  shadow.append(section)
  if (host.showPopover) host.popover = 'manual'
  document.body.append(host)
  host.showPopover?.()
  const { width, height } = host.getBoundingClientRect()
  const left = Math.max(12, Math.min(x - width / 2, innerWidth - width - 12))
  const top = y >= height + 24 ? y - height - 14 : Math.min(y + 16, innerHeight - height - 10)
  host.style.setProperty('left', left + 'px', 'important')
  host.style.setProperty('top', Math.max(8, top) + 'px', 'important')
  return host
}
