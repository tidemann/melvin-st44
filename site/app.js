// Melvin portal: language (NO default, ?lang=en, remembered choice) and the dated booking link.
// Pure functions are exported for the unit tests; init() runs only in a browser.

export const BOOKING_HOME = "https://booking.dampsauna.no/";
export const BOOKING_MELVIN = "https://booking.dampsauna.no/saunas/SAU1730211918";
export const STORAGE_KEY = "damp-lang";

export const TEXT = {
  nb: {
    title: "Velkommen til Melvin!",
    place: "Porsgrunn Gjestebrygge · Strandpromenaden",
    intro: ["Håper du får en ", "dampende deilig", " stund! Likte du det? En anmeldelse hjelper oss masse."],
    review: "Gi oss en Google-anmeldelse",
    book: "Book neste badstue",
    follow: "Følg oss på @damptelemark",
    doc: "Melvin – DAMP badstue, Porsgrunn",
  },
  en: {
    title: "Welcome to Melvin!",
    place: "Porsgrunn Guest Marina · Strandpromenaden",
    intro: ["Enjoy a ", "steamy, lovely", " sauna! Did you like it? A review helps us a lot."],
    review: "Leave us a Google review",
    book: "Book your next sauna",
    follow: "Follow us at @damptelemark",
    doc: "Melvin – DAMP sauna, Porsgrunn",
  },
};

// ?lang= wins, then the saved choice, then Norwegian.
export function pickLang(search, saved) {
  const q = new URLSearchParams(search || "").get("lang");
  if (q === "en") return "en";
  if (q === "no" || q === "nb") return "nb";
  return saved === "en" || saved === "nb" ? saved : "nb";
}

// The Melvin booking page needs ?event_date=DD.MM.YYYY (Oslo date), or it opens the booking start page.
export function bookingUrl(now = new Date()) {
  const parts = {};
  for (const p of new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Oslo", day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(now)) {
    parts[p.type] = p.value;
  }
  return BOOKING_MELVIN + "?event_date=" + parts.day + "." + parts.month + "." + parts.year;
}

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setLang(doc, lang, save) {
  const t = TEXT[lang] ? TEXT[lang] : TEXT.nb;
  const l = TEXT[lang] ? lang : "nb";
  doc.documentElement.lang = l;
  doc.title = t.doc;
  for (const e of doc.querySelectorAll("[data-i18n]")) e.textContent = t[e.dataset.i18n];
  const intro = doc.getElementById("intro");
  const strong = doc.createElement("strong");
  strong.textContent = t.intro[1];
  intro.replaceChildren(t.intro[0], strong, t.intro[2]);
  for (const b of doc.querySelectorAll("[data-set-lang]")) b.setAttribute("aria-pressed", String(b.dataset.setLang === l));
  if (save) {
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // Private mode or storage off: the choice lasts for this page only.
    }
  }
}

function init() {
  for (const b of document.querySelectorAll("[data-set-lang]")) {
    b.addEventListener("click", () => setLang(document, b.dataset.setLang, true));
  }
  const q = new URLSearchParams(location.search).get("lang");
  setLang(document, pickLang(location.search, readSaved()), q === "en" || q === "no" || q === "nb");
  document.getElementById("book").href = bookingUrl();
}

if (typeof document !== "undefined") init();
