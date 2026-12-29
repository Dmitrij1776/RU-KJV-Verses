/* RU-KJV-Verses · github.com/Dmitrij1776/RU-KJV-Verses · Apache-2.0 */
(() => {
  // pulpit/bki.mjs
  var BUNDLE_KEY = "2f2aae30c219f6f377881072b3be4aeb62f243ec3df0788e1e18ac680f020e58";
  var MAGIC = new TextEncoder().encode("PULPIT-BKI-1\0");
  var IV_LENGTH = 12;
  var toBytes = (hex) => Uint8Array.from(hex.match(/../g), (x) => Number.parseInt(x, 16));
  async function decodeBkiBytes(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (bytes.length <= MAGIC.length + IV_LENGTH + 16 || !MAGIC.every((value, i) => bytes[i] === value)) {
      throw new Error("Unsupported BKI data bundle");
    }
    const start = MAGIC.length + IV_LENGTH;
    const iv = bytes.subarray(MAGIC.length, start);
    const payload = bytes.subarray(start);
    const key = await crypto.subtle.importKey("raw", toBytes(BUNDLE_KEY), "AES-GCM", false, ["decrypt"]);
    const compressed = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: MAGIC, tagLength: 128 }, key, payload);
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
    const data = await new Response(stream).json();
    if (data.schema !== 1 || data.books?.length !== 66) throw new Error("Invalid BKI data");
    return createBible(data);
  }
  function loadBki(url) {
    const ref = String(url);
    if (!cache.has(ref)) {
      const request = fetch(url).then((response) => {
        if (!response.ok) throw new Error(`BKI bundle: HTTP ${response.status}`);
        return response.arrayBuffer();
      }).then(decodeBkiBytes);
      cache.set(ref, request);
      request.catch(() => {
        if (cache.get(ref) === request) cache.delete(ref);
      });
    }
    return cache.get(ref);
  }
  var cache = /* @__PURE__ */ new Map();
  function createBible(data) {
    const byBook = new Map(data.books.flatMap((book) => [[book.osis, book], [book.id, book]]));
    const bookList = Object.freeze(data.books.map(({ id, osis, names, testament, chapters }) => Object.freeze({ id, osis, names: Object.freeze({ ...names }), testament, chapters: chapters.length })));
    const getBook = (book) => byBook.get(book);
    const toVerse = (book, chapter, row) => ({ book: book.osis, bookId: book.id, bookName: book.names.display, chapter, verse: row[0], text: row[1], paragraphStart: !!row[2], italicSpans: row[3], markup: row[5] });
    return Object.freeze({
      translation: data.translation,
      books: bookList,
      getVerse(book, chapter, verse) {
        const target = getBook(book);
        const row = target?.chapters[chapter - 1]?.find((v) => v[0] === verse);
        return row ? toVerse(target, chapter, row) : void 0;
      },
      getChapter(book, chapter) {
        const target = getBook(book);
        return target?.chapters[chapter - 1]?.map((row) => toVerse(target, chapter, row));
      },
      getPassage(book, chapter, first, last = first) {
        if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first) return [];
        return this.getChapter(book, chapter)?.filter((v) => v.verse >= first && v.verse <= last) ?? [];
      },
      getHeadings(book, chapter) {
        return (getBook(book)?.headings ?? []).filter((h) => h.chapter === chapter);
      }
    });
  }

  // pulpit/kjv.mjs
  var cache2 = /* @__PURE__ */ new Map();
  function loadKjv(url) {
    const ref = String(url);
    if (!cache2.has(ref)) {
      const request = fetch(url).then((response) => {
        if (!response.ok) throw new Error(`KJV data: HTTP ${response.status}`);
        return response.json();
      }).then(decodeKjv);
      cache2.set(ref, request);
      request.catch(() => {
        if (cache2.get(ref) === request) cache2.delete(ref);
      });
    }
    return cache2.get(ref);
  }
  function decodeKjv(data) {
    if (data.schema !== 1 || data.translation !== "KJV 1769" || data.books?.length !== 66) throw new Error("Invalid KJV data");
    return createBible(data);
  }

  // pulpit/parallel.mjs
  async function loadParallelBible({ bkiUrl: bkiUrl2, kjvUrl: kjvUrl2 } = {}) {
    const [ru, en] = await Promise.all([loadBki(bkiUrl2), loadKjv(kjvUrl2)]);
    return createParallelBible(ru, en);
  }
  function createParallelBible(ru, en) {
    const getVerse = (book, chapter, verse) => {
      const russian = ru.getVerse(book, chapter, verse);
      const english = en.getVerse(book, chapter, verse);
      return russian && english ? { ru: russian, en: english } : void 0;
    };
    const getChapter = (book, chapter) => {
      const russian = ru.getChapter(book, chapter);
      const english = en.getChapter(book, chapter);
      if (!russian || !english) return void 0;
      if (russian.length !== english.length || russian.some((v, i) => v.verse !== english[i].verse)) throw new Error("Parallel Bible coordinate mismatch");
      return russian.map((v, i) => ({ ru: v, en: english[i] }));
    };
    const getPassage = (book, chapter, first, last = first) => {
      if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first) return [];
      return getChapter(book, chapter)?.filter((v) => v.ru.verse >= first && v.ru.verse <= last) ?? [];
    };
    return Object.freeze({ ru, en, getVerse, getChapter, getPassage });
  }

  // src/background.js
  var runtime = (globalThis.browser ?? chrome).runtime;
  var bkiUrl = runtime.getURL("data/bki-2025.pulpit");
  var kjvUrl = runtime.getURL("data/kjv-1769.json");
  runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== runtime.id || message?.type !== "passage") return;
    const { book, chapter, first, last } = message;
    loadParallelBible({ bkiUrl, kjvUrl }).then((bible) => bible.getPassage(book, chapter, first, last)).then(reply, () => reply(null));
    return true;
  });
})();
