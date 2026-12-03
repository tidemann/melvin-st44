import { test } from "node:test";
import assert from "node:assert/strict";
import { pickLang, bookingUrl, TEXT } from "../site/app.js";

test("Norwegian is the default", () => {
  assert.equal(pickLang("", null), "nb");
  assert.equal(pickLang("?lang=xx", null), "nb");
  assert.equal(pickLang("", "garbage"), "nb");
});

test("?lang= wins over the saved choice", () => {
  assert.equal(pickLang("?lang=en", "nb"), "en");
  assert.equal(pickLang("?lang=no", "en"), "nb");
  assert.equal(pickLang("?lang=nb", "en"), "nb");
});

test("the saved choice is used without ?lang=", () => {
  assert.equal(pickLang("", "en"), "en");
  assert.equal(pickLang("?x=1", "nb"), "nb");
});

test("booking link carries today's Oslo date as DD.MM.YYYY", () => {
  assert.equal(bookingUrl(new Date("2026-12-03T12:00:00Z")), "https://booking.dampsauna.no/saunas/SAU1730211918?event_date=03.12.2026");
  // 23:30 UTC on 31 Dec is already 1 Jan in Oslo (UTC+1).
  assert.equal(bookingUrl(new Date("2026-12-31T23:30:00Z")), "https://booking.dampsauna.no/saunas/SAU1730211918?event_date=01.01.2027");
  // Summer time (UTC+2): 22:30 UTC on 14 Jun is 00:30 on 15 Jun in Oslo.
  assert.equal(bookingUrl(new Date("2027-06-14T22:30:00Z")), "https://booking.dampsauna.no/saunas/SAU1730211918?event_date=15.06.2027");
});

test("NO and EN have the same keys and the copy from the design guide", () => {
  assert.deepEqual(Object.keys(TEXT.nb).sort(), Object.keys(TEXT.en).sort());
  assert.equal(TEXT.nb.review, "Gi oss en Google-anmeldelse");
  assert.equal(TEXT.en.review, "Leave us a Google review");
  assert.equal(TEXT.nb.book, "Book neste badstue");
  assert.equal(TEXT.en.book, "Book your next sauna");
  assert.equal(TEXT.en.place, "Porsgrunn Guest Marina · Strandpromenaden");
  assert.equal(TEXT.en.intro.join(""), "Enjoy a steamy, lovely sauna! Did you like it? A review helps us a lot.");
});
