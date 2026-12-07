/**
 * Build interactive person pages from the shared template.
 * Warren Buffett keeps the template's own chrome.
 * Other people pass page chrome and optional asset copies.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildBuffettData } from "./buffett-data.mjs";
import { buildMungerData } from "./munger-data.mjs";
import { buildSteveJobsData } from "./steve-jobs-data.mjs";
import { buildElonMuskData } from "./elon-musk-data.mjs";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(siteDir, "dist");
const repoRoot = path.join(siteDir, "..");

function copyTree(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const from = path.join(src, name);
    const to = path.join(dest, name);
    if (fs.statSync(from).isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function bi(zh, en) {
  return `<span class="zh">${escapeHtml(zh)}</span><span class="en">${escapeHtml(en)}</span>`;
}

function replaceBlock(html, start, end, inner) {
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  if (from < 0 || to < 0 || to < from) throw new Error(`Missing chrome block ${start}`);
  return html.slice(0, from + start.length) + inner + html.slice(to);
}

export function bakePersonChrome(html, page) {
  if (!page) return html;
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`);
  out = out.replace(/<p class="crumb">[\s\S]*?<\/p>/, `<p class="crumb">${bi(page.nameZh, page.nameEn)}</p>`);
  out = out.replace(
    /<img class="portrait"[^>]*>/,
    `<img class="portrait" id="hero-portrait" src="${escapeHtml(page.portrait)}" alt="${escapeHtml(page.portraitAlt || page.nameEn)}">`,
  );
  if (page.portraitSource) {
    const credit = `<a class="avatar-source portrait-credit" href="${escapeHtml(page.portraitSource)}" target="_blank" rel="noopener" title="${escapeHtml(page.portraitCredit || "来源")}">来源</a>`;
    out = out.replace(
      /<img class="portrait"[^>]*>/,
      (img) => `<div class="portrait-wrap">${img}${credit}</div>`,
    );
  }
  out = out.replace(/<p class="kicker">[\s\S]*?<\/p>/, `<p class="kicker" id="hero-kicker">${bi(page.kickerZh, page.kickerEn)}</p>`);
  out = out.replace(/<h1>[\s\S]*?<\/h1>/, `<h1 id="hero-title">${bi(page.nameZh, page.nameEn)}</h1>`);
  out = out.replace(
    /<div class="lede">[\s\S]*?<\/div>/,
    `<div class="lede" id="hero-lede"><p>${bi(page.ledeZh, page.ledeEn)}</p></div>`,
  );
  const milestones = (page.milestones || [])
    .map(
      (item, index) => `<div class="milestone-chip" style="border-color: ${["#FF6A13", "#FF2D78", "#7B4DFF", "#1E7BFF", "#00B8A9", "#FFB400"][index % 6]}">
            <div class="milestone-date">${escapeHtml(item.date)}</div>
            <div class="milestone-event">${bi(item.zh, item.en)}</div>
          </div>`,
    )
    .join("\n");
  out = replaceBlock(out, "<!-- milestones -->", "<!-- /milestones -->", `\n        <div class="milestones" id="milestones">\n          ${milestones}\n        </div>\n        `);
  const labels = (page.careerLabels || []).map((label) => `<span>${escapeHtml(label)}</span>`).join("\n            ");
  out = replaceBlock(out, "<!-- career-labels -->", "<!-- /career-labels -->", `\n          <div class="career-labels" id="career-labels">\n            ${labels}\n          </div>\n          `);
  if (page.nav) {
    const nav = page.nav
      .map((item) => `    <button data-section="${item.id}">${bi(item.zh, item.en)}</button>`)
      .join("\n");
    out = out.replace(/<nav class="chapter-nav" id="chapter-nav">[\s\S]*?<\/nav>/, `<nav class="chapter-nav" id="chapter-nav">\n${nav}\n  </nav>`);
  }
  if (page.headings) {
    for (const [id, heading] of Object.entries(page.headings)) {
      const re = new RegExp(`(<section class="section" id="${id}">\\s*<h2>)[\\s\\S]*?(</h2>)`);
      out = out.replace(re, `$1${bi(heading.zh, heading.en)}$2`);
    }
  }
  if (page.notes) {
    for (const [id, note] of Object.entries(page.notes)) {
      const re = new RegExp(`(<section class="section" id="${id}">[\\s\\S]*?<p class="section-note">)[\\s\\S]*?(</p>)`);
      if (!re.test(out)) throw new Error(`Missing section note for ${id}`);
      out = out.replace(re, `$1${bi(note.zh, note.en)}$2`);
    }
  }
  if (page.includeLunches === false) {
    out = out.replace(/\s*<section class="section" id="lunches">[\s\S]*?<\/section>/, "");
    out = out.replace(/\s*<button data-section="lunches">[\s\S]*?<\/button>/, "");
    out = out.replace('<div class="app-container">', '<div class="app-container scroll-tail">');
  }
  return out;
}

function writeInteractivePage({ id, data, copies }) {
  const template = fs.readFileSync(path.join(siteDir, "buffett-app-full.html"), "utf8");
  const baked = bakePersonChrome(template, data.page);
  const html = baked.replace(
    "const DATA = __DATA_PLACEHOLDER__;",
    `const DATA = ${JSON.stringify(data).replace(/</g, "\\u003c")};`,
  );
  const outDir = path.join(dist, id);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html);
  for (const copy of copies || []) {
    const from = path.join(repoRoot, copy.from);
    const to = path.join(outDir, copy.to);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (!fs.existsSync(from)) throw new Error(`Missing asset ${copy.from}`);
    fs.copyFileSync(from, to);
  }
  return data.stats;
}

export function buildBuffettApp() {
  const data = buildBuffettData();
  const stats = writeInteractivePage({
    id: "warren-buffett",
    data,
    copies: [],
  });
  const outDir = path.join(dist, "warren-buffett");
  const portraitSrc = path.join(repoRoot, "warren-buffett", "assets", "portraits", "warren-buffett-2015-selectusa-cropped.jpg");
  const portraitDest = path.join(outDir, "warren-buffett", "assets", "portraits");
  fs.mkdirSync(portraitDest, { recursive: true });
  if (fs.existsSync(portraitSrc)) {
    fs.copyFileSync(portraitSrc, path.join(portraitDest, "warren-buffett-2015-selectusa-cropped.jpg"));
  }
  copyTree(
    path.join(repoRoot, "warren-buffett/assets/portraits/people"),
    path.join(outDir, "assets/portraits/people"),
  );
  copyTree(
    path.join(repoRoot, "warren-buffett/assets/lunches"),
    path.join(outDir, "assets/lunches"),
  );
  console.log(`Built interactive Buffett page: ${stats.timeline} events, ${stats.investments} investments`);
  return {
    timeline: stats.timeline,
    investments: stats.investments,
    letters: stats.letters,
    people: stats.people,
    nodes: stats.nodes,
    edges: stats.edges,
    talks: stats.talks,
    lunches: stats.lunches,
  };
}

export function buildMungerApp() {
  const data = buildMungerData();
  const stats = writeInteractivePage({
    id: "charles-munger",
    data,
    copies: [
      {
        from: "charles-munger/assets/portraits/charlie-munger-2010.jpg",
        to: "assets/portraits/charlie-munger-2010.jpg",
      },
    ],
  });
  console.log(`Built interactive Munger page: ${stats.timeline} events, ${stats.investments} investments, writings ${stats.letters}`);
  return {
    timeline: stats.timeline,
    investments: stats.investments,
    letters: stats.letters,
    wesco: stats.wesco,
    essays: stats.essays,
    people: stats.people,
    nodes: stats.nodes,
    edges: stats.edges,
    talks: stats.talks,
    lunches: 0,
    meta: data.network.meta,
  };
}

function buildPersonApp(id, data, portraitFrom, portraitTo) {
  const stats = writeInteractivePage({
    id,
    data,
    copies: portraitFrom ? [{ from: portraitFrom, to: portraitTo }] : [],
  });
  const peopleDir = path.join(repoRoot, id, "assets", "portraits", "people");
  if (fs.existsSync(peopleDir)) {
    copyTree(peopleDir, path.join(dist, id, "assets", "portraits", "people"));
  }
  return {
    timeline: stats.timeline,
    investments: stats.investments,
    letters: stats.letters,
    people: stats.people,
    nodes: stats.nodes,
    edges: stats.edges,
    talks: stats.talks,
    lunches: 0,
    meta: data.network.meta,
  };
}

export function buildJobsApp() {
  const data = buildSteveJobsData();
  const counts = buildPersonApp(
    "steve-jobs",
    data,
    "steve-jobs/assets/portraits/steve-jobs-2010.jpg",
    "assets/portraits/steve-jobs-2010.jpg",
  );
  console.log(`Built interactive Jobs page: ${counts.timeline} events, ${counts.investments} companies, writings ${counts.letters}`);
  return counts;
}

export function buildMuskApp() {
  const data = buildElonMuskData();
  const counts = buildPersonApp(
    "elon-musk",
    data,
    "elon-musk/assets/portraits/elon-musk-2018.jpg",
    "assets/portraits/elon-musk-2018.jpg",
  );
  console.log(`Built interactive Musk page: ${counts.timeline} events, ${counts.investments} companies, writings ${counts.letters}`);
  return counts;
}
