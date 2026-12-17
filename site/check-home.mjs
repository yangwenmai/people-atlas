/**
 * Desktop home hover layout checks (requires built dist + Playwright).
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

async function runChecks(page, viewport, lang, baseUrl) {
  const failures = [];
  await page.setViewportSize(viewport);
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
    await page.waitForTimeout(120);

    const result = await page.evaluate((id) => {
      const card = document.querySelector(`.home-preview[data-person="${id}"]:not([hidden])`);
      if (!card) return { ok: false, reason: "preview card not visible" };
      const cr = card.getBoundingClientRect();
      const nodes = [...document.querySelectorAll(".home-scene .home-nodes .home-node")];
      const parts = [];
      nodes.forEach((node) => {
        node
          .querySelectorAll(".home-node-yr, .home-avatar, .home-node-no, .home-node-cap")
          .forEach((el) => parts.push({ who: node.dataset.person, r: el.getBoundingClientRect() }));
      });
      const hits = [];
      for (const p of parts) {
        const a = p.r;
        const b = cr;
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
          hits.push(p.who);
        }
      }
      const chipBad = [...card.querySelectorAll(".home-chip")].filter((chip) => {
        const r = chip.getBoundingClientRect();
        return r.right > cr.right + 1 || r.left < cr.left - 1;
      }).length;
      return {
        ok: hits.length === 0 && chipBad === 0,
        hits: [...new Set(hits)],
        chipBad,
        card: { w: cr.width, h: cr.height, top: cr.top, bottom: cr.bottom },
      };
    }, person);

    const label = `${viewport.width}x${viewport.height} ${lang} hover ${person}`;
    if (!result.ok) {
      failures.push(
        `${label}: ${result.reason || `node overlap ${result.hits.join(",")}`}${result.chipBad ? `; chip overflow ${result.chipBad}` : ""}`,
      );
    } else {
      console.log(`ok  ${label}  card ${Math.round(result.card.w)}×${Math.round(result.card.h)}`);
    }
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

for (const vp of VIEWPORTS) {
  for (const lang of ["zh", "en"]) {
    allFailures.push(...(await runChecks(page, { width: vp.w, height: vp.h }, lang, baseUrl)));
  }
}

await browser.close();
server.close();

if (allFailures.length) {
  console.error("\ncheck-home FAILED:\n" + allFailures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}
console.log(`\ncheck-home passed (${VIEWPORTS.length * 2 * PEOPLE.length} hover cases).`);