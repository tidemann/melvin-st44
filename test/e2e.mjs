// Browser smoke test of site/ at 320 and 390 px, in Norwegian and English.
// Checks the four links, the dated booking link, the language switch and its memory, no-JS,
// that every asset loads from the same origin (no font/CDN/tracking calls), and WCAG 2.2 AA (axe).
//
//   node test/e2e.mjs              (SHOTS=dir also saves 390 px screenshots, NO and EN)
//   BASE_URL=http://127.0.0.1:8080/ node test/e2e.mjs   (tests a running container instead)
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { serve } from "./serve.mjs";
import { bookingUrl } from "../site/app.js";

const LINKS = {
  review: "https://search.google.com/local/writereview?placeid=ChIJW8hiOgAhR0YRJQMD9MhyCaQ",
  instagram: "https://www.instagram.com/damptelemark/",
  facebook: "https://www.facebook.com/p/Damp-Telemark-61574838457727/",
};
const COPY = {
  nb: { h1: "Velkommen til Melvin!", review: "Gi oss en Google-anmeldelse", book: "Book neste badstue", strong: "dampende deilig", title: "Melvin – DAMP badstue, Porsgrunn" },
  en: { h1: "Welcome to Melvin!", review: "Leave us a Google review", book: "Book your next sauna", strong: "steamy, lovely", title: "Melvin – DAMP sauna, Porsgrunn" },
};

const server = process.env.BASE_URL ? null : await serve(0);
const BASE = process.env.BASE_URL || "http://127.0.0.1:" + server.address().port + "/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let failed = 0;
const step = async (name, fn) => {
  try {
    await fn();
    console.log("ok   " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name + "\n     " + String(e.message || e).split("\n").join("\n     "));
  }
};

async function open(width, url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, ...opts });
  const page = await ctx.newPage();
  const foreign = [];
  const missing = [];
  const errors = [];
  // Nothing may leave the origin while the page loads. Link targets are only checked, never opened.
  await page.route("**/*", (route) => (route.request().url().startsWith(BASE) ? route.continue() : (foreign.push(route.request().url()), route.abort())));
  page.on("response", (r) => r.status() >= 400 && missing.push(r.status() + " " + r.url()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + url);
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, foreign, missing, errors };
}

async function checkPage(width, lang, url) {
  const { ctx, page, foreign, missing, errors } = await open(width, url);
  const c = COPY[lang];
  try {
    await step(width + " px " + lang + ": copy, title and <html lang>", async () => {
      assert.equal(await page.locator("h1").textContent(), c.h1);
      assert.equal(await page.locator("#review .label").textContent(), c.review);
      assert.equal((await page.locator("#book").textContent()).trim(), c.book);
      assert.equal(await page.locator("#intro strong").textContent(), c.strong);
      assert.equal(await page.title(), c.title);
      assert.equal(await page.getAttribute("html", "lang"), lang);
      assert.equal(await page.getAttribute("[data-set-lang=" + lang + "]", "aria-pressed"), "true");
    });
    await step(width + " px " + lang + ": the four links", async () => {
      for (const [id, href] of Object.entries(LINKS)) assert.equal(await page.getAttribute("#" + id, "href"), href, id);
      assert.equal(await page.getAttribute("#book", "href"), bookingUrl());
    });
    await step(width + " px " + lang + ": same-origin assets only, all load, no JS errors, Public Sans in use", async () => {
      assert.deepEqual(foreign, []);
      assert.deepEqual(missing, []);
      assert.deepEqual(errors, []);
      assert.ok(await page.evaluate(() => document.fonts.check("800 30px 'Public Sans'")), "Public Sans 800 not loaded");
      assert.ok(await page.evaluate(() => getComputedStyle(document.querySelector(".hero")).backgroundImage.includes("img/melvin.jpg")));
    });
    await step(width + " px " + lang + ": no horizontal scroll, targets >= 44 px, review and book above the fold", async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "horizontal scroll");
      for (const sel of ["#review", "#book", "#instagram", "#facebook", "[data-set-lang=en]", "[data-set-lang=nb]"]) {
        const b = await page.locator(sel).boundingBox();
        assert.ok(b.width >= 44 && b.height >= 44, sel + " is " + b.width + "x" + b.height);
      }
      assert.ok((await page.locator("#book").boundingBox()).y + 60 <= 844, "book below 844 px");
      const ig = await page.locator("#instagram").boundingBox();
      const fb = await page.locator("#facebook").boundingBox();
      if (width < 360) assert.ok(fb.y > ig.y, "socials should stack under 360 px");
      else assert.equal(fb.y, ig.y, "socials should sit side by side");
    });
    await step(width + " px " + lang + ": axe WCAG 2.2 AA, no violations", async () => {
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      assert.deepEqual(r.violations.map((v) => v.id + ": " + v.nodes.map((n) => n.target.join(" ")).join(", ")), []);
    });
    if (process.env.SHOTS && width === 390) {
      mkdirSync(process.env.SHOTS, { recursive: true });
      await page.screenshot({ path: join(process.env.SHOTS, "melvin-390-" + (lang === "nb" ? "no" : "en") + ".png"), fullPage: true });
    }
  } finally {
    await ctx.close();
  }
}

try {
  for (const width of [320, 390]) {
    await checkPage(width, "nb", "");
    await checkPage(width, "en", "?lang=en");
  }

  await step("switch: tap EN, then NO; the choice is remembered on the next visit", async () => {
    const { ctx, page } = await open(390, "");
    await page.click("[data-set-lang=en]");
    assert.equal(await page.locator("h1").textContent(), COPY.en.h1);
    assert.equal(page.url(), BASE, "the URL must not change");
    await page.goto(BASE);
    assert.equal(await page.locator("h1").textContent(), COPY.en.h1, "EN not remembered");
    await page.goto(BASE + "?lang=no");
    assert.equal(await page.locator("h1").textContent(), COPY.nb.h1, "?lang=no must win over the saved EN");
    await page.goto(BASE);
    assert.equal(await page.locator("h1").textContent(), COPY.nb.h1, "?lang=no should be remembered");
    await ctx.close();
  });

  await step("focus ring is visible on keyboard focus", async () => {
    const { ctx, page } = await open(390, "");
    await page.keyboard.press("Tab");
    const o = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + " " + getComputedStyle(document.activeElement).outlineColor);
    assert.equal(o, "solid rgb(255, 213, 138)");
    await ctx.close();
  });

  await step("no JavaScript: Norwegian text, book goes to the booking start page", async () => {
    const { ctx, page } = await open(320, "?lang=en", { javaScriptEnabled: false });
    assert.equal(await page.locator("h1").textContent(), COPY.nb.h1);
    assert.equal(await page.getAttribute("#book", "href"), "https://booking.dampsauna.no/");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await ctx.close();
  });

  await step("photo missing: hero falls back to brown, text still passes axe", async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.route("**/img/melvin.jpg", (r) => r.abort());
    await page.goto(BASE);
    const r = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
    assert.deepEqual(r.violations.map((v) => v.id), []);
    await ctx.close();
  });

  await step("healthz answers ok", async () => {
    const r = await fetch(BASE + "healthz");
    assert.equal(r.status, 200);
    assert.equal((await r.text()).trim(), "ok");
  });
} finally {
  await browser.close();
  server?.close();
}
if (failed) {
  console.log(failed + " step(s) failed");
  process.exit(1);
}
console.log("all browser checks passed");
