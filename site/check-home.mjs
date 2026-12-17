/**
 * Desktop home layout checks (requires built dist + Playwright).
 * Usage: node site/build.mjs && node site/check-home.mjs
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, "dist");
const PEOPLE = ["warren-buffett", "charles-munger", "steve-jobs", "elon-musk"];
const VIEWPORTS = [
  { w: 1280, h: 800 },
  { w: 1366, h: 768 },
  { w: 1440, h: 900 },
];

function serveDist() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let urlPath = req.url?.split("?")[0] || "/";
      if (urlPath.endsWith("/")) urlPath += "index.html";
      const file = path.join(dist, decodeURIComponent(urlPath));
      if (!file.startsWith(dist)) {
        res.writeHead(403);
        res.end();
        return;
      }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404);
        res.end("not found");
        return;
      }
      res.writeHead(200);
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function rectsIntersect(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

async function runDefaultChecks(page, viewport, lang, baseUrl) {
  const failures = [];
  await page.setViewportSize({ width: viewport.w, height: viewport.h });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  if (lang === "en") await page.click("#lang-en");
  else await page.click("#lang-zh");
  await page.waitForTimeout(400);

  const result = await page.evaluate(() => {
    const pills = [...document.querySelectorAll(".home-pillars .home-pillar-pill")];
    const yrs = [...document.querySelectorAll(".home-scene .home-nodes .home-node-yr")];
    const bad = [];
    for (const pill of pills) {
      const pr = pill.getBoundingClientRect();
      for (const yr of yrs) {
        const y = yr.getBoundingClientRect();
        if (pr.left < y.right && pr.right > y.left && pr.top < y.bottom && pr.bottom > y.top) {
          bad.push(yr.closest(".home-node")?.dataset.person || "?");
        }
      }
    }
    const gaps = [];
    for (const pill of pills) {
      const pr = pill.getBoundingClientRect();
      for (const yr of yrs) {
        const y = yr.getBoundingClientRect();
        if (pr.bottom <= y.top) gaps.push(y.top - pr.bottom);
        else if (y.bottom <= pr.top) gaps.push(pr.top - y.bottom);
      }
    }
    return { bad: [...new Set(bad)], minVerticalGap: gaps.length ? Math.min(...gaps) : 999 };
  });

  const label = `${viewport.w}x${viewport.h} ${lang} default`;
  if (result.bad.length) {
    failures.push(`${label}: pillar chips overlap year labels (${result.bad.join(", ")})`);
  } else {
    console.log(`ok  ${label}  pillar/yr clear (min gap ${Math.round(result.minVerticalGap)}px)`);
  }
  return failures;
}

async function runHoverChecks(page, viewport, lang, baseUrl) {
  const failures = [];
  await page.setViewportSize({ width: viewport.w, height: viewport.h });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  if (lang === "en") await page.click("#lang-en");
  else await page.click("#lang-zh");
  await page.waitForTimeout(350);

  for (const person of PEOPLE) {
    await page.evaluate(() => {
      document.documentElement.classList.remove("home-focus");
      document.querySelectorAll(".home-preview").forEach((p) => {
        p.hidden = true;
      });
    });
    await page.evaluate((id) => {
      const node = document.querySelector(`.home-scene .home-nodes .home-node[data-person="${id}"]`);
      if (node) node.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    }, person);
    await page.waitForFunction(() => document.documentElement.classList.contains("home-focus"));
    await page.waitForTimeout(150);

    const result = await page.evaluate((id) => {
      const card = document.querySelector(`.home-preview[data-person="${id}"]:not([hidden])`);
      if (!card) return { ok: false, reason: "preview card not visible" };
      const cr = card.getBoundingClientRect();

      const hero = document.querySelector(".home-hero");
      const heroEls = hero
        ? [
            hero.querySelector(".home-eyebrow"),
            hero.querySelector(".home-h1") || hero.querySelector(".home-title"),
            hero.querySelector(".home-lede"),
            hero.querySelector(".home-pillars"),
          ].filter(Boolean)
        : [];
      const heroHits = heroEls
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.left < cr.right && r.right > cr.left && r.top < cr.bottom && r.bottom > cr.top;
        })
        .map((el) => el.className);

      const nodeHits = [];
      document.querySelectorAll(".home-scene .home-nodes .home-node").forEach((node) => {
        node.querySelectorAll(".home-node-yr, .home-avatar, .home-node-no, .home-node-cap").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.left < cr.right && r.right > cr.left && r.top < cr.bottom && r.bottom > cr.top) {
            nodeHits.push(node.dataset.person);
          }
        });
      });

      const chipBad = [...card.querySelectorAll(".home-chip")].filter((chip) => {
        const r = chip.getBoundingClientRect();
        return r.right > cr.right + 1 || r.left < cr.left - 1;
      }).length;

      return {
        ok: heroHits.length === 0 && [...new Set(nodeHits)].length === 0 && chipBad === 0,
        heroHits,
        nodeHits: [...new Set(nodeHits)],
        chipBad,
        card: { w: cr.width, h: cr.height, top: cr.top, bottom: cr.bottom },
      };
    }, person);

    const label = `${viewport.w}x${viewport.h} ${lang} hover ${person}`;
    if (!result.ok) {
      const bits = [];
      if (result.reason) bits.push(result.reason);
      if (result.heroHits?.length) bits.push(`hero overlap (${result.heroHits.join(";")})`);
      if (result.nodeHits?.length) bits.push(`node overlap (${result.nodeHits.join(",")})`);
      if (result.chipBad) bits.push(`chip overflow ${result.chipBad}`);
      failures.push(`${label}: ${bits.join("; ")}`);
    } else {
      console.log(`ok  ${label}  card ${Math.round(result.card.w)}×${Math.round(result.card.h)}`);
    }
  }
  return failures;
}

async function runMobileChecks(page, lang, baseUrl) {
  const failures = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  if (lang === "en") await page.click("#lang-en");
  else await page.click("#lang-zh");
  await page.waitForTimeout(400);

  const result = await page.evaluate(() => {
    const clipBad = [];
    const dotBad = [];
    const lines = [...document.querySelectorAll(".home-mobile-stats")];
    for (const el of lines) {
      if (el.scrollWidth > el.clientWidth + 1) {
        clipBad.push({ who: el.closest(".home-node")?.dataset.person || "?", sw: el.scrollWidth, cw: el.clientWidth });
      }
      for (const unit of el.querySelectorAll(".home-mobile-stat-unit")) {
        if (unit.scrollWidth > unit.clientWidth + 1) {
          clipBad.push({
            who: el.closest(".home-node")?.dataset.person || "?",
            stat: unit.textContent.trim().slice(0, 28),
            sw: unit.scrollWidth,
            cw: unit.clientWidth,
          });
        }
      }
      const units = [...el.querySelectorAll(".home-mobile-stat-unit")];
      const rects = units.map((u) => {
        const r = u.getBoundingClientRect();
        return { el: u, top: r.top, left: r.left, right: r.right, text: u.textContent.trim() };
      });
      const sorted = [...rects].sort((a, b) => a.top - b.top || a.left - b.left);
      const visual = [];
      for (const r of sorted) {
        const line = visual.find((ln) => Math.abs(ln.top - r.top) <= 3);
        if (line) line.items.push(r);
        else visual.push({ top: r.top, items: [r] });
      }
      for (const ln of visual) {
        ln.items.sort((a, b) => a.left - b.left);
        const first = ln.items[0];
        if (first.el.classList.contains("home-mobile-stat-unit--sep")) {
          dotBad.push({ who: el.closest(".home-node")?.dataset.person || "?", issue: "line-starts-with-dot" });
        }
      }
      for (const row of el.innerText.split("\n").map((s) => s.trim()).filter(Boolean)) {
        const norm = row.replace(/\s+/g, " ").trim();
        if (norm.startsWith("·") || norm.endsWith("·")) {
          dotBad.push({ who: el.closest(".home-node")?.dataset.person || "?", issue: "middot-edge", line: norm.slice(0, 48) });
        }
      }
    }

    const topBad = [];
    const oneLine = (el) => {
      if (!el || el.offsetParent === null) return true;
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
      if (!rects.length) return true;
      const tops = new Set(rects.map((r) => Math.round(r.top)));
      return tops.size <= 1;
    };
    if (!oneLine(document.querySelector(".header-row .brand"))) topBad.push("brand");
    for (const btn of document.querySelectorAll(".lang-toggle button")) {
      if (!oneLine(btn)) topBad.push(`lang-${btn.id}`);
    }
    if (!oneLine(document.querySelector(".header-row .github-link"))) topBad.push("github");
    const crumb = document.querySelector(".header-row .crumb");
    if (crumb && getComputedStyle(crumb).display !== "none" && !oneLine(crumb)) topBad.push("crumb");

    return { clipBad, dotBad, topBad };
  });

  const label = `390x844 ${lang} mobile`;
  if (result.clipBad.length) failures.push(`${label}: clipped ${JSON.stringify(result.clipBad)}`);
  if (result.dotBad.length) failures.push(`${label}: middot line edge ${JSON.stringify(result.dotBad)}`);
  if (result.topBad.length) failures.push(`${label}: topbar wrap ${result.topBad.join(", ")}`);
  if (!result.clipBad.length && !result.dotBad.length && !result.topBad.length) {
    console.log(`ok  ${label}  stats + topbar`);
  }
  return failures;
}

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error("missing dist — run node site/build.mjs first");
  process.exit(1);
}

const server = await serveDist();
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch();
const page = await browser.newPage();
const allFailures = [];
let defaultCount = 0;
let hoverCount = 0;
let mobileCount = 0;

for (const vp of VIEWPORTS) {
  for (const lang of ["zh", "en"]) {
    allFailures.push(...(await runDefaultChecks(page, vp, lang, baseUrl)));
    defaultCount++;
    const hf = await runHoverChecks(page, vp, lang, baseUrl);
    allFailures.push(...hf);
    hoverCount += PEOPLE.length;
  }
}
for (const lang of ["zh", "en"]) {
  allFailures.push(...(await runMobileChecks(page, lang, baseUrl)));
  mobileCount++;
}

await browser.close();
server.close();

if (allFailures.length) {
  console.error("\ncheck-home FAILED:\n" + allFailures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}
console.log(`\ncheck-home passed (${defaultCount} default + ${hoverCount} hover + ${mobileCount} mobile cases).`);