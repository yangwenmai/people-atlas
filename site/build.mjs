/**
 * Build the People Atlas static site from the markdown in this repository.
 *
 * Production canonical base is /people-atlas/ (the path after the GitHub
 * repository is renamed). Override with ATLAS_PRODUCTION_BASE only for a
 * local experiment. In-page navigation is relative, so the same files also
 * open at / and at /buffett-atlas/ .
 *
 *   node site/build.mjs
 *   node site/preview.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { anchorFor, escapeHtml, parseFrontMatter, parseTimeline, renderInline, renderMarkdown } from "./markdown.mjs";
import { buildBuffettApp, buildMungerApp, buildJobsApp, buildMuskApp } from "./build-buffett-app.mjs";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(siteDir, "..");
const dist = path.join(siteDir, "dist");
const REPO = "yangwenmai/people-atlas";
const BRANCH = "main";
const ORIGIN = "https://yangwenmai.github.io";

function normalizeBase(value) {
  let base = String(value || "/people-atlas/").trim();
  if (!base.startsWith("/")) base = `/${base}`;
  if (!base.endsWith("/")) base = `${base}/`;
  return base;
}

const PRODUCTION_BASE = normalizeBase(process.env.ATLAS_PRODUCTION_BASE || "/people-atlas/");

const STATUS_LABELS = [
  ["持有中", "Held"],
  ["已退出", "Exited"],
  ["情况不明", "Unclear"],
];

const PEOPLE = [
  {
    id: "warren-buffett",
    nameZh: "沃伦·巴菲特",
    nameEn: "Warren Buffett",
    kickerZh: "沃伦·巴菲特与伯克希尔",
    kickerEn: "Warren Buffett and Berkshire Hathaway",
    blurbZh: "伯克希尔的履历、投资、股东信与公开讲话。",
    blurbEn: "Berkshire timeline, investments, shareholder letters, and public talks.",
    cardAccent: "#FF6A13",
    accent: "#b8431f",
    homeChips: [
      { key: "timeline", zh: "履历", en: "Timeline" },
      { key: "investments", zh: "投资", en: "Investments" },
      { key: "letters", zh: "股东信", en: "Letters" },
      { key: "people", zh: "人物", en: "People" },
      { key: "network", zh: "关系", en: "Network" },
      { key: "talks", zh: "讲话", en: "Talks" },
      { key: "lunches", zh: "午餐", en: "Lunches" },
    ],
    portrait: "warren-buffett/assets/portraits/warren-buffett-2015-selectusa-cropped.jpg",
    portraitWidth: 818,
    portraitHeight: 1090,
    altZh: "沃伦·巴菲特在 2015 年 SelectUSA Investment Summit 上的头肩像",
    altEn: "Warren Buffett at the 2015 SelectUSA Investment Summit, head and shoulders",
    captionZh:
      "沃伦·巴菲特在 2015 年 SelectUSA Investment Summit。美国国际贸易局，2015-04-17。公有领域（美国联邦政府作品，17 U.S.C. § 105）。经 Wikimedia Commons。",
    captionEn:
      "Warren Buffett at the 2015 SelectUSA Investment Summit. U.S. International Trade Administration, 17 April 2015. Public domain (U.S. government work, 17 U.S.C. § 105). Via Wikimedia Commons.",
    sections: [
      { id: "timeline", zh: "人生履历", en: "Timeline", kind: "timeline", dir: "parts/timeline" },
      { id: "investments", zh: "逐笔投资", en: "Investments", kind: "entries", dir: "parts/investments", folders: ["companies"] },
      { id: "letters", zh: "股东信", en: "Letters", kind: "entries", dir: "parts/letters", folders: ["years"] },
      { id: "people", zh: "人物", en: "People", kind: "entries", dir: "parts/people", folders: ["profiles"] },
      { id: "network", zh: "关系网", en: "Network", kind: "network", dir: "parts/network" },
      { id: "talks", zh: "访谈与大会", en: "Talks", kind: "entries", dir: "parts/talks", folders: ["events"] },
      { id: "lunches", zh: "慈善午餐", en: "Lunches", kind: "entries", dir: "parts/lunches", folders: ["auctions"] },
    ],
  },
  {
    id: "charles-munger",
    nameZh: "查理·芒格",
    nameEn: "Charles T. Munger",
    kickerZh: "查理·芒格、日报与 Wesco",
    kickerEn: "Charles Munger, the Daily Journal, and Wesco",
    homeKickerZh: "查理·芒格与日报",
    homeKickerEn: "Charles Munger and the Daily Journal",
    blurbZh: "日报与 Wesco 的履历、投资、本人文字与公开讲话。",
    blurbEn: "Daily Journal and Wesco: timeline, investments, his writings, and talks.",
    cardAccent: "#00B8A9",
    accent: "#7B4DFF",
    homeChips: [
      { key: "timeline", zh: "履历", en: "Timeline" },
      { key: "investments", zh: "投资", en: "Investments" },
      { key: "writings", zh: "文稿", en: "Writings" },
      { key: "people", zh: "人物", en: "People" },
      { key: "network", zh: "关系", en: "Network" },
      { key: "talks", zh: "讲话", en: "Talks" },
    ],
    portrait: "charles-munger/assets/portraits/charlie-munger-2010.jpg",
    portraitWidth: 1931,
    portraitHeight: 1856,
    altZh: "查理·芒格，2010 年",
    altEn: "Charlie Munger in 2010",
    captionZh: "查理·芒格，2010 年。Nick Webb 拍摄。CC BY 2.0。来自 Wikimedia Commons，原始发布于 Flickr。",
    captionEn:
      "Charlie Munger in 2010. Photograph by Nick Webb. Licensed under CC BY 2.0. Via Wikimedia Commons; originally posted on Flickr.",
    creditLine: "Nick Webb, 2010-05-05, CC BY 2.0, Wikimedia Commons File:Charlie Munger 2.jpg",
    sections: [
      { id: "timeline", zh: "人生履历", en: "Timeline", kind: "timeline", dir: "parts/timeline" },
      { id: "investments", zh: "逐笔投资", en: "Investments", kind: "entries", dir: "parts/investments", folders: ["companies"] },
      { id: "letters", zh: "本人文稿", en: "Writings", kind: "entries", dir: "parts/letters", folders: ["wesco", "essays"] },
      { id: "people", zh: "人物", en: "People", kind: "entries", dir: "parts/people", folders: ["profiles"] },
      { id: "network", zh: "关系网", en: "Network", kind: "network", dir: "parts/network" },
      { id: "talks", zh: "访谈与大会", en: "Talks", kind: "entries", dir: "parts/talks", folders: ["events"] },
    ],
  },
  {
    id: "steve-jobs",
    nameZh: "史蒂夫·乔布斯",
    nameEn: "Steve Jobs",
    kickerZh: "史蒂夫·乔布斯与苹果",
    kickerEn: "Steve Jobs and Apple",
    blurbZh: "苹果、NeXT 与皮克斯的履历、公司与持股、本人文字与公开讲话。",
    blurbEn: "Apple, NeXT, and Pixar: the timeline, companies and holdings, his writings, and public talks.",
    cardAccent: "#1E7BFF",
    accent: "#1E7BFF",
    homeChips: [
      { key: "timeline", zh: "履历", en: "Timeline" },
      { key: "investments", zh: "公司", en: "Companies" },
      { key: "letters", zh: "文稿", en: "Writings" },
      { key: "people", zh: "人物", en: "People" },
      { key: "network", zh: "关系", en: "Network" },
      { key: "talks", zh: "讲话", en: "Talks" },
    ],
    portrait: "steve-jobs/assets/portraits/steve-jobs-2010.jpg",
    portraitWidth: 3259,
    portraitHeight: 3194,
    altZh: "史蒂夫·乔布斯在 2010 年全球开发者大会上展示 iPhone 4",
    altEn: "Steve Jobs presenting the iPhone 4 at WWDC 2010",
    captionZh: "史蒂夫·乔布斯在 2010 年全球开发者大会上展示 iPhone 4。Matthew Yohe 拍摄。CC BY-SA 3.0。来自 Wikimedia Commons（File:Steve Jobs Headshot 2010-CROP.jpg，截取自 File:Steve Jobs Headshot 2010.JPG）。",
    captionEn: "Steve Jobs presenting the iPhone 4 at WWDC 2010. Photograph by Matthew Yohe. CC BY-SA 3.0. Via Wikimedia Commons (File:Steve Jobs Headshot 2010-CROP.jpg, cropped from File:Steve Jobs Headshot 2010.JPG).",
    sections: [
      { id: "timeline", zh: "人生履历", en: "Timeline", kind: "timeline", dir: "parts/timeline" },
      { id: "investments", zh: "公司与持股", en: "Companies", kind: "entries", dir: "parts/investments", folders: ["companies"] },
      { id: "letters", zh: "本人文字", en: "Writings", kind: "entries", dir: "parts/letters", folders: ["speeches", "open-letters"] },
      { id: "people", zh: "人物", en: "People", kind: "entries", dir: "parts/people", folders: ["profiles"] },
      { id: "network", zh: "关系网", en: "Network", kind: "network", dir: "parts/network" },
      { id: "talks", zh: "访谈与大会", en: "Talks", kind: "entries", dir: "parts/talks", folders: ["events"] },
    ],
  },
  {
    id: "elon-musk",
    nameZh: "埃隆·马斯克",
    nameEn: "Elon Musk",
    kickerZh: "埃隆·马斯克与特斯拉",
    kickerEn: "Elon Musk and Tesla",
    blurbZh: "特斯拉、SpaceX 与相关公司的履历、公司与持股、本人文字与公开讲话。",
    blurbEn: "Tesla, SpaceX, and the companies around him: timeline, companies and holdings, his writings, and public talks.",
    cardAccent: "#FF2D78",
    accent: "#FF2D78",
    homeChips: [
      { key: "timeline", zh: "履历", en: "Timeline" },
      { key: "investments", zh: "公司", en: "Companies" },
      { key: "letters", zh: "文稿", en: "Writings" },
      { key: "people", zh: "人物", en: "People" },
      { key: "network", zh: "关系", en: "Network" },
      { key: "talks", zh: "讲话", en: "Talks" },
    ],
    portrait: "elon-musk/assets/portraits/elon-musk-2018.jpg",
    portraitWidth: 1666,
    portraitHeight: 2500,
    altZh: "埃隆·马斯克，2018 年 7 月在伦敦皇家学会入院日",
    altEn: "Elon Musk at the Royal Society admissions day, July 2018",
    captionZh: "埃隆·马斯克，2018 年 7 月在伦敦皇家学会入院日。Duncan Hull 拍摄。CC BY-SA 4.0。来自 Wikimedia Commons；页面将来源列为 Debbie Rowe, Photographer，并将 The Royal Society 列为署名对象。",
    captionEn: "Elon Musk at the Royal Society admissions day in London, July 2018. Photograph by Duncan Hull. CC BY-SA 4.0. Via Wikimedia Commons; the file page lists Debbie Rowe, Photographer, as the source and asks that The Royal Society be credited.",
    sections: [
      { id: "timeline", zh: "人生履历", en: "Timeline", kind: "timeline", dir: "parts/timeline" },
      { id: "investments", zh: "公司与持股", en: "Companies", kind: "entries", dir: "parts/investments", folders: ["companies"] },
      { id: "letters", zh: "本人文字", en: "Writings", kind: "entries", dir: "parts/letters", folders: ["master-plans"] },
      { id: "people", zh: "人物", en: "People", kind: "entries", dir: "parts/people", folders: ["profiles"] },
      { id: "network", zh: "关系网", en: "Network", kind: "network", dir: "parts/network" },
      { id: "talks", zh: "访谈与大会", en: "Talks", kind: "entries", dir: "parts/talks", folders: ["events"] },
    ],
  },
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function read(rel) {
  return fs.readFileSync(path.join(repoRoot, rel), "utf8");
}

function exists(rel) {
  return fs.existsSync(path.join(repoRoot, rel));
}

function blob(rel) {
  return `https://github.com/${REPO}/blob/${BRANCH}/${rel}`;
}

function bi(zh, en) {
  return `<span class="zh">${escapeHtml(zh)}</span><span class="en">${escapeHtml(en)}</span>`;
}

function listMd(relDir) {
  const abs = path.join(repoRoot, relDir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((name) => name.endsWith(".md") && !name.startsWith("_"))
    .sort()
    .map((name) => path.posix.join(relDir, name));
}

function canonical(pathname) {
  const base = PRODUCTION_BASE.replace(/\/$/, "");
  if (pathname === "/") return `${ORIGIN}${base}/`;
  return `${ORIGIN}${base}${pathname.endsWith("/") ? pathname : `${pathname}/`}`;
}

function shell(opts) {
  const depth = opts.depth;
  const prefix = depth === 0 ? "" : "../".repeat(depth);
  const personAttr = opts.personId ? ` data-person="${opts.personId}"` : "";
  const style = opts.accent ? ` style="--accent:${opts.accent}"` : "";
  return `<!DOCTYPE html>
<html lang="zh-Hans" data-lang="zh"${personAttr}${style}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="atlas-production-base" content="${escapeHtml(PRODUCTION_BASE)}">
${opts.fixAssets ? `<script>
(function () {
  var path = location.pathname;
  var base = "/";
  if (path === "/people-atlas" || path.indexOf("/people-atlas/") === 0) base = "/people-atlas/";
  else if (path === "/buffett-atlas" || path.indexOf("/buffett-atlas/") === 0) base = "/buffett-atlas/";
  else if (location.hostname.endsWith(".github.io")) base = "/people-atlas/";
  document.write('<base href="' + location.origin + base + '">');
})();
</script>` : ""}
<title>${escapeHtml(opts.title)}</title>
<link rel="canonical" href="${escapeHtml(opts.canonical)}">
<link rel="icon" href="${prefix}assets/favicon.svg">
<script>
try {
  var stored = localStorage.getItem("atlas-lang");
  if (stored === "en" || stored === "zh") {
    document.documentElement.dataset.lang = stored;
    document.documentElement.lang = stored === "en" ? "en" : "zh-Hans";
  }
} catch (err) {}
</script>
<link rel="stylesheet" href="${prefix}assets/site.css">
</head>
<body>
<a class="skip" href="#content">${bi("跳到正文", "Skip to content")}</a>
<header class="top">
  <div class="wrap top-row">
    <a class="brand" href="${depth === 0 ? "./" : "../"}">People Atlas</a>
    <p class="crumb">${opts.crumb}</p>
    <div class="tools">
      <div class="lang" role="group" aria-label="Language">
        <button type="button" data-set-lang="zh" aria-pressed="true">中文</button>
        <button type="button" data-set-lang="en" aria-pressed="false">EN</button>
      </div>
      <a class="github" href="https://github.com/${REPO}">GitHub</a>
    </div>
  </div>
  ${opts.nav || ""}
</header>
<main id="content" class="wrap">
${opts.main}
</main>
<footer class="wrap foot">
  <p><a href="${blob("LICENSE")}">CC BY 4.0</a> · <a href="https://github.com/${REPO}">${REPO}</a></p>
</footer>
<script src="${prefix}assets/site.js"></script>
</body>
</html>
`;
}

function sectionNav(person) {
  const links = person.sections
    .map((section) => `<a href="#${section.id}">${bi(section.zh, section.en)}</a>`)
    .join("");
  return `<div class="wrap section-nav">${links}</div>`;
}

function fileLinks(rels) {
  const links = rels
    .filter((rel) => exists(rel))
    .map((rel) => `<a href="${blob(rel)}">${escapeHtml(path.posix.basename(rel))}</a>`)
    .join("");
  if (!links) return "";
  return `<p class="file-links">${bi("仓库文件", "Repository files")} ${links}</p>`;
}

const rendered = new Set();

function linker(fromRel) {
  return (href) => {
    if (!href || href.startsWith("#") || /^(https?:)?\/\//.test(href) || href.startsWith("mailto:")) return href;
    const pathPart = href.split("#")[0];
    if (!pathPart.endsWith(".md")) return href;
    const abs = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), pathPart));
    if (rendered.has(abs)) return `#${anchorFor(abs)}`;
    return blob(abs);
  };
}

function stripTitle(body) {
  return body.replace(/^#[ \t]+[^\n]*\n+/, "");
}

function orderFromIndex(indexBody) {
  if (!indexBody) return [];
  const order = [];
  for (const match of indexBody.matchAll(/\(((?:\.\/)?[^)\s]+\.md)\)/gi)) {
    order.push(match[1].replace(/^\.\//, ""));
  }
  return order;
}

function entryFiles(person, section) {
  const sectionDir = `${person.id}/${section.dir}`;
  const files = [];
  for (const folder of section.folders || []) {
    files.push(...listMd(`${sectionDir}/${folder}`));
  }
  const indexRel = `${sectionDir}/INDEX.md`;
  const order = exists(indexRel) ? orderFromIndex(read(indexRel)) : [];
  return files.sort((a, b) => {
    const ra = order.indexOf(path.posix.relative(sectionDir, a));
    const rb = order.indexOf(path.posix.relative(sectionDir, b));
    const ia = ra === -1 ? order.length : ra;
    const ib = rb === -1 ? order.length : rb;
    return ia - ib || a.localeCompare(b);
  });
}

function register(person) {
  for (const section of person.sections) {
    const sectionDir = `${person.id}/${section.dir}`;
    for (const name of ["INDEX.md", "SOURCES.md"]) {
      const rel = `${sectionDir}/${name}`;
      if (exists(rel)) rendered.add(rel);
    }
    if (section.kind === "entries") {
      for (const file of entryFiles(person, section)) rendered.add(file);
    }
  }
}

function otherAtlas(personId, slug) {
  if ((slug === "charles-munger" || slug === "charlie-munger") && personId !== "charles-munger") {
    return { href: "../charles-munger/", zh: "本库中的查理·芒格图集", en: "Charles Munger atlas in this library" };
  }
  if (slug === "warren-buffett" && personId !== "warren-buffett") {
    return { href: "../warren-buffett/", zh: "本库中的沃伦·巴菲特图集", en: "Warren Buffett atlas in this library" };
  }
  return null;
}

function renderEntry(person, file) {
  const raw = read(file);
  const parsed = parseFrontMatter(raw);
  const slug = path.posix.basename(file, ".md");
  const h1 = (parsed.body.match(/^#\s+(.+)$/m) || [])[1] || slug;
  const nameZh = parsed.data.name_zh || h1;
  const nameEn = parsed.data.name_en || h1;
  const status = parsed.data.status || "";
  const statusLabel = STATUS_LABELS.find((pair) => pair[0] === status);
  const badge = statusLabel ? bi(statusLabel[0], statusLabel[1]) : status ? escapeHtml(status) : "";
  const jump = otherAtlas(person.id, slug);
  const body = renderMarkdown(stripTitle(parsed.body), { link: linker(file) });
  return `<details class="entry" id="${anchorFor(file)}" data-status="${escapeHtml(status)}">
<summary><span class="who">${bi(nameZh, nameEn)}</span>${badge ? `<span class="badge">${badge}</span>` : ""}</summary>
<div class="entry-body">
${jump ? `<p class="atlas-jump"><a href="${jump.href}">${bi(jump.zh, jump.en)}</a></p>` : ""}
${body}
<p class="file-links"><a href="${blob(file)}">${bi("仓库中的原文", "Source file in the repository")}</a></p>
</div>
</details>`;
}

function renderTimeline(person, section) {
  const rel = `${person.id}/${section.dir}/timeline.md`;
  const parsed = parseTimeline(stripTitle(parseFrontMatter(read(rel)).body));
  const decades = [];
  for (const event of parsed.events) {
    if (!event.year) continue;
    const decade = Math.floor(event.year / 10) * 10;
    if (!decades.includes(decade)) decades.push(decade);
  }
  decades.sort((a, b) => a - b);
  const buttons = [
    `<button type="button" data-decade="all" aria-pressed="true">${bi("全部", "All")} ${parsed.events.length}</button>`,
    ...decades.map(
      (decade) =>
        `<button type="button" data-decade="${decade}" aria-pressed="false">${decade}${bi(" 年代", "s")}</button>`,
    ),
  ].join("");
  const events = parsed.events
    .map((event, index) => {
      const fields = event.fields;
      const titleZh = fields.zhTitle || event.date;
      const titleEn = fields.enTitle || fields.zhTitle || event.date;
      const noteZh = fields.zhNote ? `<div class="zh">${renderInline(fields.zhNote, linker(rel))}</div>` : "";
      const noteEn = fields.enNote
        ? `<div class="en">${renderInline(fields.enNote, linker(rel))}</div>`
        : `<div class="en"><p class="fallback">${bi("", "This entry’s prose is written in Chinese in the archive. English quotations inside it are unchanged.")}</p>${fields.zhNote ? renderInline(fields.zhNote, linker(rel)) : ""}</div>`;
      const extra = fields.extra.map((item) => `<p>${renderInline(item, linker(rel))}</p>`).join("");
      const source = fields.source ? `<p class="file-links">${bi("来源", "Source")} ${renderInline(fields.source, linker(rel))}</p>` : "";
      const decade = event.year ? Math.floor(event.year / 10) * 10 : "unknown";
      return `<article class="event" id="event-${person.id}-${index + 1}" data-decade="${decade}">
<div class="event-date">${escapeHtml(event.date)}</div>
<div>
<h3>${bi(titleZh, titleEn)}</h3>
${noteZh}
${noteEn}
${extra}
${source}
</div>
</article>`;
    })
    .join("\n");
  return {
    count: parsed.events.length,
    intro: renderMarkdown(parsed.intro, { link: linker(rel) }),
    html: `<section class="page-section" id="timeline" data-decade="all">
<h2>${bi(section.zh, section.en)}</h2>
<p class="note">${bi(`共 ${parsed.events.length} 条，来自 timeline.md。日期沿用档案里的写法。有英文 Event / Note 的条目会随语言切换；没有的，英文界面仍显示中文正文。`, `${parsed.events.length} entries from timeline.md. Dates stay as written in the archive. Entries with an English Event / Note follow the language switch; the others keep their Chinese prose in English mode.`)}</p>
${fileLinks([rel, `${person.id}/${section.dir}/README.md`, `${person.id}/${section.dir}/SOURCES.md`])}
<div class="toolbar"><div class="filters">${buttons}</div></div>
${events}
${sourcesBlock(person, section)}
</section>`,
  };
}

function sourcesBlock(person, section) {
  const rel = `${person.id}/${section.dir}/SOURCES.md`;
  if (!exists(rel)) return "";
  const body = renderMarkdown(stripTitle(parseFrontMatter(read(rel)).body), { link: linker(rel) });
  return `<details class="sources" id="${anchorFor(rel)}">
<summary><span class="who">${bi("来源与口径", "Sources and how the figures are counted")}</span></summary>
<div class="entry-body">${body}<p class="file-links"><a href="${blob(rel)}">SOURCES.md</a></p></div>
</details>`;
}

function renderEntries(person, section) {
  const sectionDir = `${person.id}/${section.dir}`;
  const indexRel = `${sectionDir}/INDEX.md`;
  const files = entryFiles(person, section);
  const catalog = exists(indexRel)
    ? `<div class="catalog" id="${anchorFor(indexRel)}">${renderMarkdown(read(indexRel), { link: linker(indexRel) })}</div>`
    : "";
  const statusButtons =
    section.id === "investments"
      ? `<div class="filters">${[
          `<button type="button" data-status="all" aria-pressed="true">${bi("全部状态", "All statuses")}</button>`,
          ...STATUS_LABELS.map(([zh, en]) => {
            const count = files.filter((file) => parseFrontMatter(read(file)).data.status === zh).length;
            if (!count) return "";
            return `<button type="button" data-status="${escapeHtml(zh)}" aria-pressed="false">${bi(zh, en)} ${count}</button>`;
          }),
        ].join("")}</div>`
      : "";
  const cards = files.map((file) => renderEntry(person, file)).join("\n");
  return `<section class="page-section" id="${section.id}">
<h2>${bi(section.zh, section.en)}</h2>
${fileLinks([`${sectionDir}/README.md`, indexRel, `${sectionDir}/SOURCES.md`])}
<div class="toolbar">
<label class="search">${bi("筛选正文", "Filter text")}<input type="search" data-filter-input="${section.id}"></label>
${statusButtons}
</div>
${catalog}
${cards}
${sourcesBlock(person, section)}
</section>`;
}

function renderNetwork(person, section) {
  const rel = `${person.id}/${section.dir}/network.json`;
  const data = JSON.parse(read(rel));
  const nodes = data.nodes || [];
  const edges = data.edges || [];
  const names = new Map(nodes.map((node) => [node.id, node.name || node.id]));
  const types = [];
  for (const node of nodes) {
    if (node.type && !types.includes(node.type)) types.push(node.type);
  }
  const relations = [];
  for (const edge of edges) {
    if (edge.relation && !relations.includes(edge.relation)) relations.push(edge.relation);
  }
  const max = Math.max(...types.map((type) => nodes.filter((node) => node.type === type).length), 1);
  const bars = types
    .map((type) => {
      const count = nodes.filter((node) => node.type === type).length;
      const width = Math.max(4, Math.round((count / max) * 100));
      return `<div class="bar"><span>${escapeHtml(type)}</span><span class="bar-track"><span style="width:${width}%"></span></span><span>${count}</span></div>`;
    })
    .join("");
  const typeButtons = [
    `<button type="button" data-node-type-btn="all" aria-pressed="true">${bi("全部类型", "All types")} ${nodes.length}</button>`,
    ...types.map(
      (type) =>
        `<button type="button" data-node-type-btn="${escapeHtml(type)}" aria-pressed="false">${escapeHtml(type)} ${nodes.filter((node) => node.type === type).length}</button>`,
    ),
  ].join("");
  const relationOptions = [
    `<option value="all">All / 全部</option>`,
    ...relations.map((relation) => `<option value="${escapeHtml(relation)}">${escapeHtml(relation)}</option>`),
  ].join("");
  const nodeRows = nodes
    .map((node) => {
      const label = escapeHtml(node.name || node.id);
      return `<tr data-node-id="${escapeHtml(node.id)}" data-node-type="${escapeHtml(node.type || "")}">
<th scope="row"><button type="button" class="linkish" data-pick-node="${escapeHtml(node.id)}">${label}</button><div class="file-links"><code>${escapeHtml(node.id)}</code></div></th>
<td class="fit">${escapeHtml(node.type || "")}</td>
<td>${escapeHtml(node.description || "")}</td>
<td>${escapeHtml(node.sources || "")}</td>
</tr>`;
    })
    .join("");
  const edgeRows = edges
    .map((edge) => {
      const from = names.get(edge.from) || edge.from;
      const to = names.get(edge.to) || edge.to;
      return `<tr data-from="${escapeHtml(edge.from || "")}" data-to="${escapeHtml(edge.to || "")}" data-relation="${escapeHtml(edge.relation || "")}">
<td>${escapeHtml(from)}<div class="file-links"><code>${escapeHtml(edge.from || "")}</code></div></td>
<td>${escapeHtml(to)}<div class="file-links"><code>${escapeHtml(edge.to || "")}</code></div></td>
<td class="fit">${escapeHtml(edge.relation || "")}</td>
<td>${escapeHtml(edge.description || "")}</td>
<td>${escapeHtml(edge.sources || "")}</td>
</tr>`;
    })
    .join("");
  const notes = data.meta && data.meta.notes ? `<p>${escapeHtml(data.meta.notes)}</p>` : "";
  const asOf = data.meta
    ? `<p class="note">${escapeHtml(
        [data.meta.as_of_primary && `as of ${data.meta.as_of_primary}`, data.meta.as_of_subsequent_events && `later events ${data.meta.as_of_subsequent_events}`]
          .filter(Boolean)
          .join(" · "),
      )}</p>`
    : "";
  return {
    nodes: nodes.length,
    edges: edges.length,
    meta: data.meta || {},
    html: `<section class="page-section" id="network">
<h2>${bi(section.zh, section.en)}</h2>
<p class="note">${bi(
      `节点 ${nodes.length}，关系 ${edges.length}。下表来自 network.json。点一个人名或公司名，只留下与它相连的边。`,
      `${nodes.length} nodes, ${edges.length} ties. The tables are network.json. Choose a name to keep only the ties that touch it.`,
    )}</p>
${notes}
${asOf}
${fileLinks([rel, `${person.id}/${section.dir}/network.md`, `${person.id}/${section.dir}/README.md`, `${person.id}/${section.dir}/SOURCES.md`])}
<div class="bars" role="img" aria-label="${person.id} nodes by type">${bars}</div>
<div class="toolbar">
<div class="filters">${typeButtons}</div>
<label class="search">${bi("关系类型", "Relation")}<select data-relation-filter>${relationOptions}</select></label>
<button type="button" class="ghost" data-pick-node="">${bi("清除选择", "Clear selection")}</button>
</div>
<div class="table-wrap"><table>
<thead><tr><th>${bi("节点", "Node")}</th><th class="fit">${bi("类型", "Type")}</th><th>${bi("说明", "Note")}</th><th>${bi("来源", "Source")}</th></tr></thead>
<tbody>${nodeRows}</tbody>
</table></div>
<div class="table-wrap"><table>
<thead><tr><th>${bi("从", "From")}</th><th>${bi("到", "To")}</th><th class="fit">${bi("关系", "Relation")}</th><th>${bi("说明", "Note")}</th><th>${bi("来源", "Source")}</th></tr></thead>
<tbody>${edgeRows}</tbody>
</table></div>
</section>`,
  };
}

function stat(n, zhUnit, enUnit, zhLabel, enLabel) {
  return `<div class="stat"><div class="stat-n">${n}<span class="zh">${escapeHtml(zhUnit)}</span><span class="en">${escapeHtml(enUnit)}</span></div><div class="stat-l">${bi(zhLabel, enLabel)}</div></div>`;
}

function portraitFigure(person, prefix) {
  const file = `${prefix}assets/portraits/${path.posix.basename(person.portrait)}`;
  const credit = person.creditLine ? `<p class="credit-line">${escapeHtml(person.creditLine)}</p>` : "";
  return `<figure class="portrait">
<img src="${file}" alt="${escapeHtml(person.altZh)}" data-alt-zh="${escapeHtml(person.altZh)}" data-alt-en="${escapeHtml(person.altEn)}" width="${person.portraitWidth}" height="${person.portraitHeight}">
<figcaption>
<p class="caption">${bi(person.captionZh, person.captionEn)}</p>
${credit}
<p class="file-links"><a href="${blob(`${person.id}/assets/portraits/ATTRIBUTION.md`)}">ATTRIBUTION.md</a></p>
</figcaption>
</figure>`;
}

function buildPerson(person, counts) {
  const timeline = renderTimeline(person, person.sections.find((section) => section.kind === "timeline"));
  const network = renderNetwork(person, person.sections.find((section) => section.kind === "network"));
  counts.timeline = timeline.count;
  counts.nodes = network.nodes;
  counts.edges = network.edges;
  counts.meta = network.meta;
  const parts = person.sections.map((section) => {
    if (section.kind === "timeline") return timeline.html;
    if (section.kind === "network") return network.html;
    return renderEntries(person, section);
  });
  const stats = [
    stat(counts.timeline, "条", "entries", "人生履历", "Life timeline"),
    stat(counts.investments, "份", "files", "逐笔投资", "Investment files"),
    person.id === "charles-munger"
      ? stat(counts.letters, "篇", "pieces", `文稿 · Wesco ${counts.wesco}，文章 ${counts.essays}`, `Writings · Wesco ${counts.wesco}, essays ${counts.essays}`)
      : stat(counts.letters, "封", "letters", "已整理股东信", "Letter notes"),
    stat(counts.people, "位", "people", "人物档案", "People profiles"),
    stat(counts.nodes, "个", "nodes", `节点 · ${counts.edges} 条关系`, `Nodes · ${counts.edges} ties`),
    stat(counts.talks, "场", "talks", "访谈与大会", "Talks and meetings"),
  ];
  if (person.id === "warren-buffett") {
    stats.push(stat(counts.lunches, "份", "files", "慈善午餐档案", "Charity-lunch files"));
  }
  const main = `<article class="hero">
${portraitFigure(person, "../")}
<div>
<p class="kicker">${bi(person.kickerZh, person.kickerEn)}</p>
<h1>${bi(person.nameZh, person.nameEn)}</h1>
<div class="stats">${stats.join("")}</div>
<div class="lede">${timeline.intro}</div>
</div>
</article>
${parts.join("\n")}`;
  return shell({
    depth: 1,
    personId: person.id,
    accent: person.accent,
    title: `${person.nameZh} · ${person.nameEn} · People Atlas`,
    canonical: canonical(`/${person.id}/`),
    crumb: `${bi(person.nameZh, person.nameEn)}`,
    nav: sectionNav(person),
    main,
  });
}

function countFiles(person) {
  const counts = { investments: 0, letters: 0, people: 0, talks: 0, lunches: 0, wesco: 0, essays: 0 };
  for (const section of person.sections) {
    if (section.kind !== "entries") continue;
    const files = entryFiles(person, section);
    if (section.id === "letters" && person.id === "charles-munger") {
      counts.wesco = files.filter((file) => file.includes("/wesco/")).length;
      counts.essays = files.filter((file) => file.includes("/essays/")).length;
      counts.letters = files.length;
    } else if (section.id === "letters") counts.letters = files.length;
    else if (section.id === "investments") counts.investments = files.length;
    else if (section.id === "people") counts.people = files.length;
    else if (section.id === "talks") counts.talks = files.length;
    else if (section.id === "lunches") counts.lunches = files.length;
  }
  return counts;
}

function chipValue(summary, key) {
  if (key === "network") return `${summary.nodes}/${summary.edges}`;
  if (key === "writings") return `${summary.wesco}+${summary.essays}`;
  return summary[key];
}

function homeCard(person, summary) {
  const bits = (person.homeChips || []).map((chip) => [chipValue(summary, chip.key), chip.zh, chip.en]);
  const chips = bits
    .map(
      ([n, zh, en], index) =>
        `<span class="home-chip" style="--chip:${["#FF6A13", "#FF2D78", "#7B4DFF", "#1E7BFF", "#00B8A9", "#FFB400", "#FF6A13"][index]}"><b>${n}</b> ${bi(zh, en)}</span>`,
    )
    .join("");
  const kickerZh = person.homeKickerZh || person.kickerZh;
  const kickerEn = person.homeKickerEn || person.kickerEn;
  return `<a class="home-card" href="${person.id}/" style="--card:${person.cardAccent}">
<img src="assets/portraits/${path.posix.basename(person.portrait)}" alt="${escapeHtml(person.altZh)}" data-alt-zh="${escapeHtml(person.altZh)}" data-alt-en="${escapeHtml(person.altEn)}" width="${person.portraitWidth}" height="${person.portraitHeight}">
<div>
<p class="home-kicker">${bi(kickerZh, kickerEn)}</p>
<h2>${bi(person.nameZh, person.nameEn)}</h2>
<p class="home-blurb">${bi(person.blurbZh, person.blurbEn)}</p>
<p class="home-chips">${chips}</p>
<p class="home-go">${bi("阅读", "Read")} →</p>
</div>
</a>`;
}

function buildHome(summaries) {
  const cards = PEOPLE.map((person) => homeCard(person, summaries[person.id])).join("");
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>人物目录 · People Atlas</title>
<link rel="canonical" href="${escapeHtml(canonical("/"))}">
<link rel="icon" href="assets/favicon.svg">
<script>
try {
  var stored = localStorage.getItem("atlas-lang");
  if (stored === "en" || stored === "zh") {
    document.documentElement.dataset.lang = stored;
    document.documentElement.lang = stored === "en" ? "en" : "zh-Hans";
  }
} catch (err) {}
</script>
<style>
* { box-sizing: border-box; }
body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background: #fff; color: #111; line-height: 1.6; overflow-x: hidden; }
.zh { display: inline; } .en { display: none; }
html[data-lang="en"] .zh { display: none; }
html[data-lang="en"] .en { display: inline; }
.app-header { position: sticky; top: 0; z-index: 100; background: rgba(255,255,255,0.95); backdrop-filter: blur(10px); border-bottom: 1px solid #e5e5e5; }
.header-row { max-width: 1320px; margin: 0 auto; padding: 14px 24px; display: flex; align-items: center; gap: 24px; }
.brand { font-size: 17px; font-weight: 700; color: #111; text-decoration: none; }
.crumb { flex: 1; margin: 0; color: #6D28D9; font-weight: 500; }
.lang-toggle { display: flex; gap: 3px; border: 1px solid #d4d4d4; border-radius: 7px; padding: 2px; background: #f8f8f8; }
.lang-toggle button { border: 0; background: transparent; padding: 5px 13px; border-radius: 5px; cursor: pointer; font-weight: 600; color: #6D28D9; }
.lang-toggle button[aria-pressed="true"] { background: #111; color: #fff; }
.github-link { font-size: 13px; color: #111; font-weight: 600; text-decoration: none; opacity: 0.7; }
.wrap { max-width: 1320px; margin: 0 auto; padding: 48px 24px 32px; }
.page-kicker { margin: 0 0 8px; color: #7C3AED; font-size: 14px; font-weight: 600; }
h1 { font-size: 42px; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 12px; }
.lead { max-width: 46rem; color: #333; margin: 0 0 28px; }
.home-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap: 22px; }
.home-card { display: grid; grid-template-columns: 148px 1fr; gap: 18px; text-decoration: none; color: inherit; background: #fff; border: 1px solid #e5e5e5; border-top: 4px solid var(--card, #FF6A13); border-radius: 16px; padding: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
.home-card img { width: 148px; height: 188px; object-fit: cover; object-position: top; border-radius: 12px; }
.home-kicker { margin: 0 0 6px; color: var(--card, #7C3AED); font-size: 13px; font-weight: 700; }
.home-card h2 { margin: 0 0 8px; font-size: 28px; letter-spacing: -0.02em; }
.home-blurb { margin: 0 0 12px; color: #333; font-size: 14px; line-height: 1.5; }
.home-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; }
.home-chip { background: var(--chip); color: #fff; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 700; }
.home-chip b { font-size: 14px; }
.home-go { margin: 14px 0 0; font-weight: 800; color: var(--card, #FF6A13); }
.foot { padding-top: 8px; color: #444; font-size: 14px; }
.foot p { margin: 0; }
.foot a { color: #1E7BFF; font-weight: 700; }
@media (max-width: 900px) {
  .github-link { display: none; }
  .header-row { gap: 12px; padding: 12px 16px; }
  .wrap { padding: 28px 16px; }
  h1 { font-size: 32px; }
  .home-list { grid-template-columns: 1fr; }
  .home-card { grid-template-columns: 140px 1fr; gap: 14px; align-items: start; }
  .home-card img { width: 140px; height: 176px; }
  .home-card h2 { font-size: 24px; }
}
</style>
</head>
<body>
<header class="app-header">
  <div class="header-row">
    <a class="brand" href="./">People Atlas</a>
    <p class="crumb">${bi("人物目录", "People")}</p>
    <div class="lang-toggle" role="group" aria-label="Language">
      <button type="button" id="lang-zh" aria-pressed="true">中文</button>
      <button type="button" id="lang-en" aria-pressed="false">EN</button>
    </div>
    <a class="github-link" href="https://github.com/${REPO}">GitHub</a>
  </div>
</header>
<main class="wrap">
  <p class="page-kicker">People Atlas</p>
  <h1>${bi("人物目录", "People")}</h1>
  <p class="lead">${bi("沃伦·巴菲特、查理·芒格、史蒂夫·乔布斯与埃隆·马斯克的公开履历、投资和文字，逐条注明出处。", "Public timelines, investments, and writings of Warren Buffett, Charles Munger, Steve Jobs, and Elon Musk, each note tied to a source.")}</p>
  <div class="home-list">${cards}</div>
</main>
<footer class="wrap foot">
  <p><a href="https://github.com/${REPO}/blob/main/LICENSE">CC BY 4.0</a> · <a href="https://github.com/${REPO}">${REPO}</a></p>
</footer>
<script>
const langButtons = { zh: document.getElementById('lang-zh'), en: document.getElementById('lang-en') };
function setLang(lang) {
  document.documentElement.dataset.lang = lang;
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hans';
  langButtons.zh.setAttribute('aria-pressed', lang === 'zh');
  langButtons.en.setAttribute('aria-pressed', lang === 'en');
  localStorage.setItem('atlas-lang', lang);
  document.querySelectorAll('[data-alt-zh]').forEach((img) => {
    img.alt = lang === 'en' ? img.dataset.altEn : img.dataset.altZh;
  });
}
langButtons.zh.addEventListener('click', () => setLang('zh'));
langButtons.en.addEventListener('click', () => setLang('en'));
if (document.documentElement.dataset.lang === 'en') setLang('en');
</script>
</body>
</html>
`;
}

function buildMissing() {
  return shell({
    depth: 0,
    fixAssets: true,
    title: "未找到 · People Atlas",
    canonical: canonical("/"),
    crumb: bi("未找到", "Not found"),
    main: `<h1>${bi("这个地址没有页面", "Nothing at this address")}</h1>
<p><a id="home-404" href="/people-atlas/">${bi("回到人物目录", "Back to the people index")}</a></p>`,
  });
}

function copyAssets() {
  fs.cpSync(path.join(siteDir, "static"), path.join(dist, "assets"), { recursive: true });
  const portraitDir = path.join(dist, "assets", "portraits");
  fs.mkdirSync(portraitDir, { recursive: true });
  for (const person of PEOPLE) {
    fs.copyFileSync(path.join(repoRoot, person.portrait), path.join(portraitDir, path.posix.basename(person.portrait)));
  }
  const wide = "warren-buffett/assets/portraits/warren-buffett-2015-selectusa.jpg";
  if (exists(wide)) fs.copyFileSync(path.join(repoRoot, wide), path.join(portraitDir, path.posix.basename(wide)));
}

function main() {
  for (const person of PEOPLE) register(person);
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  copyAssets();
  const summaries = {};
  for (const person of PEOPLE) {
    let counts;
    
    // Use interactive app for Warren Buffett, traditional markdown for others
    if (person.id === "warren-buffett") {
      counts = buildBuffettApp();
      console.log(`Built interactive Warren Buffett page`);
    } else if (person.id === "charles-munger") {
      counts = buildMungerApp();
      console.log(`Built interactive Charlie Munger page`);
    } else if (person.id === "steve-jobs") {
      counts = buildJobsApp();
    } else if (person.id === "elon-musk") {
      counts = buildMuskApp();
    } else {
      counts = countFiles(person);
      const html = buildPerson(person, counts);
      const outDir = path.join(dist, person.id);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, "index.html"), html);
    }
    
    summaries[person.id] = counts;
  }
  fs.writeFileSync(path.join(dist, "index.html"), buildHome(summaries));
  fs.writeFileSync(path.join(dist, "404.html"), buildMissing());
  fs.writeFileSync(path.join(dist, ".nojekyll"), "");
  fs.writeFileSync(
    path.join(dist, "atlas.json"),
    `${JSON.stringify(
      {
        productionBase: PRODUCTION_BASE,
        productionOrigin: ORIGIN,
        repository: REPO,
        people: PEOPLE.map((person) => person.id),
      },
      null,
      2,
    )}\n`,
  );

  const munger = summaries["charles-munger"];
  const buffett = summaries["warren-buffett"];
  const jobs = summaries["steve-jobs"];
  const musk = summaries["elon-musk"];
  const mungerHtml = fs.readFileSync(path.join(dist, "charles-munger", "index.html"), "utf8");
  const buffettHtml = fs.readFileSync(path.join(dist, "warren-buffett", "index.html"), "utf8");
  const jobsHtml = fs.readFileSync(path.join(dist, "steve-jobs", "index.html"), "utf8");
  const muskHtml = fs.readFileSync(path.join(dist, "elon-musk", "index.html"), "utf8");
  const homeHtml = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const attribution = read("charles-munger/assets/portraits/ATTRIBUTION.md");
  assert(munger.timeline === 27, `Munger timeline ${munger.timeline}, expected 27`);
  assert(munger.investments === 8, `Munger investments ${munger.investments}, expected 8`);
  assert(munger.wesco === 13, `Munger Wesco letters ${munger.wesco}, expected 13`);
  assert(munger.essays === 3, `Munger essays ${munger.essays}, expected 3`);
  assert(munger.people === 7, `Munger people ${munger.people}, expected 7`);
  assert(munger.nodes === 27 && munger.edges === 35, `Munger network ${munger.nodes}/${munger.edges}, expected 27/35`);
  assert(munger.meta.node_count === 27 && munger.meta.edge_count === 35, "Munger network.json meta counts drifted");
  assert(munger.talks === 3, `Munger talks ${munger.talks}, expected 3`);
  assert(attribution.includes("Nick Webb"), "Munger attribution lost Nick Webb");
  assert(attribution.includes("2010-05-05"), "Munger attribution lost 2010-05-05");
  assert(attribution.includes("CC BY 2.0"), "Munger attribution lost CC BY 2.0");
  assert(attribution.includes("Charlie Munger 2.jpg"), "Munger attribution lost the Wikimedia file name");
  assert(mungerHtml.includes("Nick Webb, 2010-05-05, CC BY 2.0, Wikimedia Commons File:Charlie Munger 2.jpg"), "rendered Munger credit drifted");
  assert(!mungerHtml.includes('id="lunches"'), "Munger page must not invent a lunches section");
  assert(!mungerHtml.includes("#6e4426"), "Munger page must not use the old brown");
  assert(mungerHtml.includes("https://www.youtube.com/embed/9VVPO3KWj3A"), "official Daily Journal embed missing");
  assert(!mungerHtml.includes("youtube.com/embed/GcWYv6vy80Y"), "unofficial 2015 video was embedded");
  assert(mungerHtml.includes("https://www.youtube.com/watch?v=GcWYv6vy80Y"), "2015 outbound link missing");
  assert(!/\]\(https?:/.test(mungerHtml), "markdown link leaked into the Munger page");
  assert(buffett.timeline === 53, `Buffett timeline ${buffett.timeline}, expected 53`);
  assert(buffett.investments === 30, `Buffett investments ${buffett.investments}`);
  assert(buffett.letters === 29, `Buffett letters ${buffett.letters}`);
  assert(buffett.people === 20, `Buffett people ${buffett.people}`);
  assert(buffett.nodes === 151 && buffett.edges === 203, `Buffett network ${buffett.nodes}/${buffett.edges}`);
  assert(buffett.talks === 42, `Buffett talks ${buffett.talks}, expected 42`);
  assert(buffett.lunches === 21, `Buffett lunches ${buffett.lunches} (21 original Power of One series, excluding 2026 Seat at the Table)`);
  assert(homeHtml.includes("<title>人物目录 · People Atlas</title>"), "home title is not the catalog title");
  assert(homeHtml.includes("沃伦·巴菲特、查理·芒格、史蒂夫·乔布斯与埃隆·马斯克的公开履历、投资和文字，逐条注明出处。"), "home lede drifted");
  assert(homeHtml.includes("Public timelines, investments, and writings of Warren Buffett, Charles Munger, Steve Jobs, and Elon Musk, each note tied to a source."), "home English lede drifted");
  assert(homeHtml.includes("伯克希尔的履历、投资、股东信与公开讲话。"), "Buffett card blurb missing");
  assert(homeHtml.includes("日报与 Wesco 的履历、投资、本人文字与公开讲话。"), "Munger card blurb missing");
  assert(homeHtml.includes("查理·芒格与日报"), "Munger card kicker drifted");
  assert(homeHtml.includes(">阅读<") && homeHtml.includes(">Read<"), "home entry is not 阅读 / Read");
  assert(homeHtml.includes("--card:#FF6A13") && homeHtml.includes("--card:#00B8A9") && homeHtml.includes("--card:#1E7BFF") && homeHtml.includes("--card:#FF2D78"), "home cards lost their distinct accents");
  assert(homeHtml.includes("steve-jobs/") && homeHtml.includes("elon-musk/"), "home is missing Jobs or Musk");
  assert(homeHtml.includes("苹果、NeXT 与皮克斯的履历、公司与持股、本人文字与公开讲话。"), "Jobs card blurb missing");
  assert(homeHtml.includes("特斯拉、SpaceX 与相关公司的履历、公司与持股、本人文字与公开讲话。"), "Musk card blurb missing");
  assert(!homeHtml.includes("人物图集"), "home still says 人物图集");
  assert(!homeHtml.includes("已经整理好"), "home still uses the archive-status lede");
  assert(!homeHtml.includes("进入"), "home still says 进入");
  assert(!homeHtml.includes("档案写在"), "home still explains where the markdown lives");
  assert(!homeHtml.includes("Markdown"), "home still mentions Markdown");
  assert(homeHtml.includes("warren-buffett/") && homeHtml.includes("charles-munger/"), "home is missing a person");
  assert(homeHtml.includes("yangwenmai/people-atlas"), "home footer lost the repository");
  assert(homeHtml.includes("CC BY 4.0"), "home footer lost the license");
  assert((homeHtml.match(/CC BY 4\.0/g) || []).length === 1, "home footer is no longer a single license line");
  assert(!homeHtml.includes("buffett-atlas"), "home still mentions the old repository");
  assert(!homeHtml.includes("CONTRIBUTING"), "home still links the contributor guide");
  assert(!homeHtml.includes("生产环境"), "home still explains the production path");
  assert(!homeHtml.includes("#6e4426"), "home still uses the old brown");
  assert(!homeHtml.includes("#b8431f") && !homeHtml.includes("#7c2d12"), "home still uses the paper-theme accent");
  assert(mungerHtml.includes("1962 起"), "Munger spans lost the Wheeler mark");
  assert(mungerHtml.includes("买入价格、买入日"), "Munger spans lost the BYD gap");
  assert(mungerHtml.includes("1997 年 1 月"), "Munger spans lost the Costco caveat");
  assert(fs.existsSync(path.join(dist, "assets", "portraits", "charlie-munger-2010.jpg")), "Munger portrait was not copied");
  function pageData(html) {
    const marker = "const DATA = ";
    const start = html.indexOf(marker);
    const end = html.indexOf(";\n", start);
    return JSON.parse(html.slice(start + marker.length, end));
  }
  const buffettPage = pageData(buffettHtml);
  const jobsPage = pageData(jobsHtml);
  const muskPage = pageData(muskHtml);
  const sourced = (data) => data.timeline.events.every((event) => String(event.source || event.sourceHtml || "").includes("href="));
  assert(buffettHtml.includes("<title>沃伦·巴菲特 · Warren Buffett · People Atlas</title>"), "Buffett title drifted");
  assert(sourced(buffettPage), "a Buffett timeline item is missing a source link");
  assert(sourced(jobsPage), "a Jobs timeline item is missing a source link");
  assert(sourced(muskPage), "a Musk timeline item is missing a source link");
  assert(buffettHtml.includes("https://www.berkshirehathaway.com/qtrly/2ndqtr10.pdf"), "BNSF 10-Q link was not rendered");
  assert(!buffettHtml.includes("[2010 年第二季度 10-Q](https://www.berkshirehathaway.com/qtrly/2ndqtr10.pdf)"), "BNSF 10-Q is still raw markdown");
  assert(buffettPage.timeline.events.every((event) => !event.titleEn), "Buffett timeline English was invented");
  assert(buffettHtml.includes("(No English text in this entry.)"), "Buffett English gap label missing");
  assert(!buffettHtml.includes("该年度摘句待补充"), "Buffett letters still say 待补充");
  for (const [name, html] of [["buffett", buffettHtml], ["munger", mungerHtml], ["jobs", jobsHtml], ["musk", muskHtml], ["home", homeHtml]]) {
    assert(!/\]\(https?:/.test(html), `markdown link leaked into the ${name} page`);
  }
  assert(jobs.timeline === 23, `Jobs timeline ${jobs.timeline}, expected 23`);
  assert(jobs.investments === 4, `Jobs companies ${jobs.investments}, expected 4`);
  assert(jobs.letters === 7, `Jobs writings ${jobs.letters}, expected 7`);
  assert(jobs.people === 7, `Jobs people ${jobs.people}, expected 7`);
  assert(jobs.nodes === 14 && jobs.edges === 20, `Jobs network ${jobs.nodes}/${jobs.edges}, expected 14/20`);
  assert(jobs.talks === 3, `Jobs talks ${jobs.talks}, expected 3`);
  assert(jobs.meta.node_count === 14 && jobs.meta.edge_count === 20, "Jobs network meta drifted");
  assert(jobsHtml.includes("https://www.youtube.com/embed/UF8uR6Z6KLc"), "Stanford embed missing");
  assert(!jobsHtml.includes("youtube.com/embed/Hd_ptbiPoXM"), "the second Stanford video was embedded");
  assert(jobsHtml.includes("https://www.youtube.com/watch?v=Hd_ptbiPoXM") || jobsHtml.includes("news.stanford.edu"), "Stanford outbound material missing");
  assert(!jobsHtml.includes('id="lunches"'), "Jobs page must not invent a lunches section");
  assert(jobsHtml.includes("Matthew Yohe") && jobsHtml.includes("CC BY-SA 3.0") && jobsHtml.includes("Steve Jobs Headshot 2010-CROP.jpg"), "Jobs portrait credit missing");
  assert(jobsHtml.includes("存档页"), "Jobs archive letters are not labeled");
  assert(musk.timeline === 35, `Musk timeline ${musk.timeline}, expected 35`);
  assert(musk.investments === 10, `Musk companies ${musk.investments}, expected 10`);
  assert(musk.letters === 2, `Musk writings ${musk.letters}, expected 2`);
  assert(musk.people === 8, `Musk people ${musk.people}, expected 8`);
  assert(musk.nodes === 28 && musk.edges === 36, `Musk network ${musk.nodes}/${musk.edges}, expected 28/36`);
  assert(musk.talks === 4, `Musk talks ${musk.talks}, expected 4`);
  assert(musk.meta.node_count === 28 && musk.meta.edge_count === 36, "Musk network meta drifted");
  assert(muskHtml.includes("https://www.youtube.com/embed/IgKWPdJWuBQ"), "TED embed missing");
  assert(muskHtml.includes("https://www.youtube.com/embed/j0z4FweCy4M"), "AI Day 2021 embed missing");
  assert(muskHtml.includes("https://www.youtube.com/embed/ODSJsviD_SU"), "AI Day 2022 embed missing");
  assert(muskHtml.includes("https://www.youtube.com/embed/49e7LrxS3FQ"), "2022 shareholder embed missing");
  assert(!muskHtml.includes('id="lunches"'), "Musk page must not invent a lunches section");
  assert(muskHtml.includes("Duncan Hull") && muskHtml.includes("CC BY-SA 4.0") && muskHtml.includes("The Royal Society") && muskHtml.includes("Debbie Rowe"), "Musk portrait credit missing");
  assert(muskHtml.includes("The Tesla Team"), "Musk page should say the later master plans are signed by The Tesla Team");
  assert(!jobsPage.page.statsCards.some((card) => String(card.labelZh).includes("享年")), "Jobs age card leaked");
  assert(!muskPage.page.statsCards.some((card) => String(card.labelZh).includes("享年")), "Musk age card leaked");
  assert(jobsPage.page.showEventAges === false && muskPage.page.showEventAges === false, "age labels should stay off");
  console.log(`Built ${dist}`);
  console.log(`production base ${PRODUCTION_BASE}`);
  console.log(`warren-buffett timeline ${buffett.timeline}, investments ${buffett.investments}, letters ${buffett.letters}, people ${buffett.people}, network ${buffett.nodes}/${buffett.edges}, talks ${buffett.talks}, lunches ${buffett.lunches}`);
  console.log(`charles-munger timeline ${munger.timeline}, investments ${munger.investments}, wesco ${munger.wesco}, essays ${munger.essays}, people ${munger.people}, network ${munger.nodes}/${munger.edges}, talks ${munger.talks}`);
  console.log(`steve-jobs timeline ${jobs.timeline}, investments ${jobs.investments}, letters ${jobs.letters}, people ${jobs.people}, network ${jobs.nodes}/${jobs.edges}, talks ${jobs.talks}`);
  console.log(`elon-musk timeline ${musk.timeline}, investments ${musk.investments}, letters ${musk.letters}, people ${musk.people}, network ${musk.nodes}/${musk.edges}, talks ${musk.talks}`);
}

main();
