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
    birthYear: 1930,
    deathYear: 2026,
    birthPlaceZh: "生于奥马哈",
    birthPlaceEn: "Born in Omaha",
    pillarZh: "价值投资",
    pillarEn: "Value investing",
    quoteZh: "我们的目标是以合理的价格找到出色的企业，而不是以便宜的价格买到平庸的企业。",
    quoteEn:
      "Our goal is to find an outstanding business at a sensible price, not a mediocre business at a bargain price.",
    quoteSourceZh: "1987 年致股东信",
    quoteSourceEn: "1987 shareholder letter",
    avatarObjectPosition: "50% 12%",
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
    birthYear: 1924,
    deathYear: 2023,
    birthPlaceZh: "生于奥马哈",
    birthPlaceEn: "Born in Omaha",
    pillarZh: "多元思维",
    pillarEn: "Latticework of models",
    quoteZh: "偶尔，成功的投资需要按兵不动。",
    quoteEn: "occasionally successful investing requires inactivity.",
    quoteSourceZh: "2002 年 Wesco 致股东信",
    quoteSourceEn: "2002 Wesco shareholder letter",
    avatarObjectPosition: "50% 16%",
    avatarScale: 2.55,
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
    birthYear: 1955,
    deathYear: 2011,
    birthPlaceZh: "出生年份",
    birthPlaceEn: "Birth year",
    pillarZh: "产品直觉",
    pillarEn: "Product intuition",
    quoteZh: "求知若饥，虚心若愚。",
    quoteEn: "Stay hungry. Stay foolish.",
    quoteSourceZh: "2005 年斯坦福毕业典礼演讲准备稿",
    quoteSourceEn: "2005 Stanford Commencement preparation text",
    avatarObjectPosition: "42% 18%",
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
    birthYear: 1971,
    birthPlaceZh: "出生年份",
    birthPlaceEn: "Birth year",
    pillarZh: "第一性原理",
    pillarEn: "First principles",
    quoteZh: "所以，简而言之，总计划是：1. 做跑车；2. 用这笔钱做一辆买得起的车；3. 再用这笔钱做一辆更买得起的车；4. 在做上述事情的同时，也提供零排放发电选项。",
    quoteEn:
      "So, in short, the master plan is: 1. Build sports car; 2. Use that money to build an affordable car; 3. Use that money to build an even more affordable car; 4. While doing above, also provide zero emission electric power generation options.",
    quoteSourceZh: "The Secret Tesla Motors Master Plan（2006-08-02）",
    quoteSourceEn: "The Secret Tesla Motors Master Plan (2 Aug 2006)",
    avatarObjectPosition: "50% 15%",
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


const HOME_CHIP_COLORS = ["#FF6A13", "#FF2D78", "#7B4DFF", "#1E7BFF", "#00B8A9", "#FFB400"];

function homeChipRow(person, summary) {
  const bits = (person.homeChips || []).map((chip) => [chipValue(summary, chip.key), chip.zh, chip.en]);
  return bits
    .map(
      ([n, zh, en], index) =>
        `<span class="home-chip" style="--chip:${HOME_CHIP_COLORS[index % HOME_CHIP_COLORS.length]}"><b>${n}</b> ${bi(zh, en)}</span>`,
    )
    .join("");
}

function homeMobileStats(person, summary) {
  const chips = (person.homeChips || []).slice(0, 4);
  const bits = [];
  chips.forEach((chip, index) => {
    const n = chipValue(summary, chip.key);
    const stat = `<span class="home-mobile-stat"><span class="zh">${n}\u00a0${chip.zh}</span><span class="en">${n}\u00a0${chip.en}</span></span>`;
    const sepClass = index % 2 === 1 ? " home-mobile-stat-unit--sep" : "";
    bits.push(`<span class="home-mobile-stat-unit${sepClass}">${stat}</span>`);
    if (index === 1) bits.push('<span class="home-mobile-stats-break" aria-hidden="true"></span>');
  });
  return `<p class="home-mobile-stats">${bits.join("")}</p>`;
}

/** Scene geometry ported from uploads/mockup.html (page Y minus 64px header → 1440×836 scene). */
const HOME_SCENE_W = 1440;
const HOME_SCENE_H = 836;
/** Scene pixels used for vertical fit (labels below; tail room above 836). */
const HOME_SCENE_FIT_H = 800;
const HOME_HEADER_Y = 64;

function homePathLayout(count) {
  const n = Math.max(1, count);
  const anchors =
    n === 4
      ? [
          { x: 236, pathY: 688, nodeTop: 412, stemCurve: 680, stemPortrait: 570 },
          { x: 584, pathY: 662, nodeTop: 386, stemCurve: 654, stemPortrait: 544 },
          { x: 936, pathY: 636, nodeTop: 360, stemCurve: 628, stemPortrait: 518 },
          { x: 1284, pathY: 610, nodeTop: 334, stemCurve: 602, stemPortrait: 492 },
        ]
      : Array.from({ length: n }, (_, i) => {
          const t = n === 1 ? 0.5 : i / (n - 1);
          const x = Math.round(236 + t * (1284 - 236));
          const pathY = Math.round(740 - t * 78);
          const nodeTop = pathY - 278;
          const stemCurve = pathY - 8;
          const stemPortrait = nodeTop + 158;
          return { x, pathY, nodeTop, stemCurve, stemPortrait };
        });
  return anchors;
}

function homePathSvg(anchors, accents) {
  if (anchors.length === 0) return "";
  const curve =
    anchors.length === 4
      ? `M40 700 C 120 700, 160 688, 236 688 C 390 688, 430 662, 584 662 C 740 662, 790 636, 936 636 C 1090 636, 1140 610, 1284 610 C 1350 610, 1376 604, 1404 598`
      : anchors
          .map((a, i) => (i === 0 ? `M40 ${a.pathY} L ${a.x} ${a.pathY}` : `L ${a.x} ${a.pathY}`))
          .join(" ");
  const dots = anchors
    .map((a, i) => `<circle class="path-dot" data-idx="${i}" cx="${a.x}" cy="${a.pathY}" r="6" fill="${accents[i] || "#111"}"/>`)
    .join("");
  const stems = anchors
    .map(
      (a, i) =>
        `<path class="path-stem" data-idx="${i}" d="M${a.x} ${a.stemCurve} V ${a.stemPortrait}" stroke="${accents[i]}" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round" fill="none"/>`,
    )
    .join("");
  const tail = `<path class="path-tail" d="M1404 598 C 1418 595, 1428 592, 1438 589" fill="none" stroke="${accents[anchors.length - 1]}" stroke-opacity=".4" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>`;
  return `<svg class="home-path-svg" viewBox="0 0 ${HOME_SCENE_W} ${HOME_SCENE_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<defs>
<linearGradient id="homePathGrad" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="1410" y2="0">
<stop offset="0" stop-color="#FF6A13"/><stop offset=".33" stop-color="#00B8A9"/><stop offset=".66" stop-color="#1E7BFF"/><stop offset="1" stop-color="#FF2D78"/>
</linearGradient>
</defs>
<path class="path-main" d="${curve}" fill="none" stroke="url(#homePathGrad)" stroke-width="3" stroke-linecap="round"/>
${anchors.length === 4 ? tail : ""}
<g stroke="#fff" stroke-width="3">${dots}</g>
<g>${stems}</g>
</svg>`;
}

function homeAvatarStyle(person) {
  const bits = [];
  if (person.avatarObjectPosition) bits.push(`object-position:${person.avatarObjectPosition}`);
  if (person.avatarScale) bits.push(`--avatar-scale:${person.avatarScale}`);
  return bits.length ? ` style="${bits.join(";")}"` : "";
}

function homeLifeYears(person) {
  const from = person.birthYear;
  const to = person.deathYear ? String(person.deathYear) : "";
  const zh = to ? `${from} — ${to}` : `${from} —`;
  const en = to ? `${from} – ${to}` : `${from} –`;
  return bi(zh, en);
}

function homeNode(person, summary, index, anchor, { mobile = false } = {}) {
  const num = String(index + 1).padStart(2, "0");
  const file = `assets/portraits/${path.posix.basename(person.portrait)}`;
  const avatar = homeAvatarStyle(person);
  const scaleVar = person.avatarScale ? `--avatar-scale:${person.avatarScale};` : "";
  const nx = ((anchor.x / HOME_SCENE_W) * 100).toFixed(4);
  const ny = ((anchor.nodeTop / HOME_SCENE_H) * 100).toFixed(4);
  const capTop = anchor.pathY - anchor.nodeTop + 26;
  const posStyle = mobile ? "" : `--nx:${nx}%;--ny:${ny}%;--cap-top:${capTop}px;`;
  const a11y = mobile ? "" : ` aria-describedby="preview-${person.id}"`;
  return `<a class="home-node" href="${person.id}/" data-person="${person.id}" data-idx="${index}" data-node-x="${anchor.x}" data-node-y="${anchor.nodeTop}" style="--card:${person.cardAccent};--c:${person.cardAccent};${scaleVar}${posStyle}"${a11y}>
<span class="home-node-yr">${person.birthYear}<small>${bi(person.birthPlaceZh, person.birthPlaceEn)}</small></span>
<span class="home-avatar"><img src="${file}" alt="${escapeHtml(person.altZh)}" data-alt-zh="${escapeHtml(person.altZh)}" data-alt-en="${escapeHtml(person.altEn)}" width="150" height="150"${avatar}></span>
<span class="home-node-no">${num}</span>
<span class="home-node-body">
<span class="home-node-cap">
<strong class="home-node-name">${bi(person.nameZh, person.nameEn)}</strong>
<span class="home-node-en">${escapeHtml(person.nameEn.toUpperCase())}</span>
<span class="home-node-pillar">${bi(person.pillarZh, person.pillarEn)}</span>
</span>
${homeMobileStats(person, summary)}
<span class="home-go">${bi("阅读", "Read")} →</span>
</span>
</a>`;
}

function homePreview(person, summary, index) {
  const num = String(index + 1).padStart(2, "0");
  const file = `assets/portraits/${path.posix.basename(person.portrait)}`;
  const avatar = homeAvatarStyle(person);
  const scaleVar = person.avatarScale ? `--avatar-scale:${person.avatarScale};` : "";
  const chips = homeChipRow(person, summary);
  const hint = bi("点击节点打开详情", "Click node to read");
  return `<article class="home-preview" id="preview-${person.id}" data-person="${person.id}" data-idx="${index}" hidden style="--c:${person.cardAccent};--card:${person.cardAccent};${scaleVar}">
<div class="home-preview-top">
<span class="home-avatar home-avatar--sm"><img src="${file}" alt=""${avatar}></span>
<div><p class="home-preview-name">${bi(person.nameZh, person.nameEn)}</p><p class="home-preview-meta">${escapeHtml(person.nameEn)} · ${num}</p></div>
<p class="home-preview-pillar">${bi(person.pillarZh, person.pillarEn)}</p>
</div>
<blockquote class="home-preview-quote">${bi(person.quoteZh, person.quoteEn)}</blockquote>
<p class="home-preview-src">${bi(person.quoteSourceZh, person.quoteSourceEn)}</p>
<p class="home-chips">${chips}</p>
<p class="home-preview-go"><a href="${person.id}/">${bi("阅读", "Read")} →</a><small>${hint}</small></p>
</article>`;
}

function homeIndexRow(person, index) {
  const num = String(index + 1).padStart(2, "0");
  return `<a class="home-index-row" href="${person.id}/" style="--c:${person.cardAccent}"><span class="home-index-n">${num}</span><span class="home-index-name">${bi(person.nameZh, person.nameEn)}</span><span class="home-index-yr">${homeLifeYears(person)}</span></a>`;
}
function buildHome(summaries) {
  const anchors = homePathLayout(PEOPLE.length);
  const accents = PEOPLE.map((p) => p.cardAccent);
  const nodes = PEOPLE.map((person, i) => homeNode(person, summaries[person.id], i, anchors[i])).join("");
  const mobileNodes = PEOPLE.map((person, i) => homeNode(person, summaries[person.id], i, anchors[i], { mobile: true })).join("");
  const previews = PEOPLE.map((person, i) => homePreview(person, summaries[person.id], i)).join("");
  const indexRows = PEOPLE.map((person, i) => homeIndexRow(person, i)).join("");
  const pathSvg = homePathSvg(anchors, accents);
  const pillarSpans = PEOPLE.map(
    (p) => `<span class="home-pillar-pill" style="--c:${p.cardAccent}">${bi(p.pillarZh, p.pillarEn)}</span>`,
  ).join('<i class="home-pillar-dash" aria-hidden="true"></i>');
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>人物路径 · People Atlas</title>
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
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background: #fff; color: #111; line-height: 1.6; overflow-x: hidden; }
.zh { display: inline; } .en { display: none; }
html[data-lang="en"] .zh { display: none; }
html[data-lang="en"] .en { display: inline; }
.app-header { position: sticky; top: 0; z-index: 100; background: rgba(255,255,255,0.95); backdrop-filter: blur(10px); border-bottom: 1px solid #e5e5e5; flex-shrink: 0; }
.header-row { max-width: 1320px; margin: 0 auto; padding: 14px 24px; display: flex; align-items: center; gap: 24px; }
.brand { font-size: 17px; font-weight: 700; color: #111; text-decoration: none; }
.crumb { flex: 1; margin: 0; color: #6D28D9; font-weight: 500; }
.lang-toggle { display: flex; gap: 3px; border: 1px solid #d4d4d4; border-radius: 7px; padding: 2px; background: #f8f8f8; }
.lang-toggle button { border: 0; background: transparent; padding: 5px 13px; border-radius: 5px; cursor: pointer; font-weight: 600; color: #6D28D9; white-space: nowrap; word-break: keep-all; line-break: strict; }
.lang-toggle button[aria-pressed="true"] { background: #111; color: #fff; }
.github-link { font-size: 13px; color: #111; font-weight: 600; text-decoration: none; opacity: 0.7; }
.home-main { flex: 1; display: flex; flex-direction: column; align-items: center; width: 100%; margin: 0 auto; padding: 0; overflow: hidden; min-height: 0; }
.home-scene-fit { flex: 1; width: 100%; display: flex; justify-content: center; align-items: flex-start; min-height: 0; overflow: hidden; height: calc(${HOME_SCENE_H}px * var(--home-scale, 1)); }
.home-scene { position: relative; width: ${HOME_SCENE_W}px; height: ${HOME_SCENE_H}px; transform: scale(var(--home-scale, 1)); transform-origin: top center; flex-shrink: 0; will-change: transform; }
.home-wash { position: absolute; inset: 0; pointer-events: none; z-index: 0;
  background: radial-gradient(560px 380px at 14% 72%, rgba(255,106,19,.08), transparent 70%),
    radial-gradient(560px 380px at 39% 64%, rgba(0,184,169,.08), transparent 70%),
    radial-gradient(560px 380px at 64% 56%, rgba(30,123,255,.07), transparent 70%),
    radial-gradient(560px 380px at 89% 48%, rgba(255,45,120,.07), transparent 70%),
    linear-gradient(180deg,#ffffff 0%,#fbfbfd 100%); }
.home-hero { position: absolute; z-index: 3; left: 84px; top: 36px; width: 592px; padding: 0; max-width: 592px; }
.home-eyebrow { display: flex; align-items: center; gap: 12px; margin: 0 0 14px; font-size: 13px; font-weight: 600; letter-spacing: .18em; color: #6D28D9; }
.home-eyebrow i { display: block; width: 36px; height: 1px; background: #6D28D9; opacity: .6; }
.home-title { margin: 0; font-family: "Songti SC", "STSong", "Noto Serif CJK SC", serif; font-weight: 700; font-size: clamp(32px, 4vw, 58px); line-height: 1.18; letter-spacing: .01em; }
.home-title-line { display: block; }
.home-title em { font-style: normal; display: block; }
.home-title-gradient { display: inline-block; background: linear-gradient(90deg, #FF6A13 0%, #00B8A9 36%, #1E7BFF 68%, #FF2D78 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
.home-lede { margin: 14px 0 0; max-width: 40rem; font-size: 16px; line-height: 1.75; color: #3a3a40; }
.home-pillars { margin: 12px 0 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; max-width: 372px; }
.home-pillar-pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px 6px 10px; border: 1px solid #e5e5e5; border-radius: 999px; background: #fff; }
.home-pillar-pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
.home-pillar-dash { display: block; width: 20px; height: 1px; background: #cfcfd6; margin: 0 4px; flex-shrink: 0; }
html[data-lang="en"] .home-pillars { font-size: 10.5px; gap: 3px; margin-top: 10px; max-width: 348px; }
html[data-lang="en"] .home-pillar-pill { padding: 3px 7px 3px 6px; gap: 5px; }
html[data-lang="en"] .home-pillar-dash { width: 10px; margin: 0 2px; }
.home-index { position: absolute; z-index: 3; right: 84px; top: 48px; width: 300px; border-top: 1px solid #e5e5e5; transition: opacity .18s ease; }
.home-index-cap { margin: 0; padding: 10px 0 6px; font-size: 12px; letter-spacing: .18em; color: #9a9aa3; font-weight: 600; }
.home-index-row { display: grid; grid-template-columns: 34px 1fr auto; align-items: baseline; gap: 10px; padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-size: 14px; text-decoration: none; color: inherit; }
.home-index-n { font-family: "Songti SC", serif; font-size: 15px; color: var(--c); font-weight: 700; }
.home-index-name { font-weight: 600; }
.home-index-yr { font-variant-numeric: tabular-nums; color: #9a9aa3; font-size: 13px; }
.home-path-stage { position: absolute; inset: 0; z-index: 1; margin: 0; padding: 0; pointer-events: none; overflow: visible; }
.home-path-svg { position: absolute; left: 0; top: 0; width: ${HOME_SCENE_W}px; height: ${HOME_SCENE_H}px; overflow: visible; pointer-events: none; }
.home-node { position: absolute; z-index: 4; text-decoration: none; color: inherit; transition: opacity .16s ease, filter .16s ease, box-shadow .16s ease; outline-offset: 4px; pointer-events: auto; }
.home-avatar { display: block; width: 150px; height: 150px; border-radius: 50%; overflow: hidden; background: #fff;
  box-shadow: 0 0 0 5px #fff, 0 0 0 7px var(--c), 0 20px 44px rgba(17,17,17,.15); }
.home-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(var(--avatar-scale, 1)); transform-origin: center 28%; }
.home-avatar--sm { width: 46px; height: 46px; box-shadow: 0 0 0 2px #fff, 0 0 0 3.5px var(--c); }
.home-node-yr { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(100% + 14px); white-space: nowrap; font-family: "Songti SC", serif; font-size: 16px; letter-spacing: .18em; color: #444; font-variant-numeric: tabular-nums; }
.home-node-yr small { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; letter-spacing: .06em; font-size: 12px; color: #9a9aa3; margin-left: 8px; }
.home-node-no { position: absolute; right: -8px; top: -6px; width: 32px; height: 32px; border-radius: 50%; background: #111; color: #fff; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 3px #fff; }
.home-node-cap { position: absolute; left: 50%; transform: translateX(-50%); top: var(--cap-top, 306px); white-space: nowrap; text-align: center; }
.home-node-name { display: block; font-size: 25px; font-weight: 700; letter-spacing: -.01em; line-height: 1.25; }
.home-node-en { display: block; margin-top: 3px; font-size: 12px; font-weight: 500; letter-spacing: .14em; color: #9a9aa3; text-transform: uppercase; }
.home-node-pillar { display: inline-block; margin-top: 10px; font-family: "Songti SC", serif; font-size: 22px; font-weight: 700; color: var(--c); letter-spacing: .1em; }
.home-node-pillar .zh::before { content: "「"; opacity: .55; font-weight: 400; }
.home-node-pillar .zh::after { content: "」"; opacity: .55; font-weight: 400; }
.home-node .home-go, .home-node .home-mobile-stats { display: none; }
.home-preview-wrap { position: absolute; inset: 0; z-index: 6; pointer-events: none; }
.home-preview[hidden] { display: none !important; }
.home-preview { pointer-events: auto; position: absolute; left: 715px; top: 20px; width: 455px; max-width: calc(100% - 730px); max-height: min(var(--preview-max-h, 230px), 230px); overflow: auto; background: #fff; border: 1px solid #e6e6ea; border-radius: 14px; padding: 11px 14px 10px;
  box-shadow: 0 22px 48px rgba(17,17,17,.12); }
.home-preview::before { content: ""; position: absolute; left: 0; top: 14px; bottom: 14px; width: 4px; border-radius: 0 4px 4px 0; background: var(--c); }
.home-preview-top { display: flex; align-items: flex-start; gap: 10px; }
.home-preview-name { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.25; }
.home-preview-meta { margin: 2px 0 0; font-size: 10px; color: #9a9aa3; letter-spacing: .08em; }
.home-preview-pillar { margin: 0 0 0 auto; font-family: "Songti SC", serif; font-weight: 700; color: var(--c); font-size: 14px; white-space: nowrap; }
.home-preview-pillar .zh::before { content: "「"; opacity: .55; }
.home-preview-pillar .zh::after { content: "」"; opacity: .55; }
.home-preview-quote { margin: 8px 0 0; padding: 0; border: 0; font-family: "Songti SC", serif; font-size: 17px; line-height: 1.48; font-weight: 600; color: #1a1a1a;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
  word-break: keep-all; line-break: strict; overflow-wrap: normal; }
.home-preview-src { margin: 5px 0 0; font-size: 11.5px; color: #5f5f66; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.home-preview-src.is-hidden { display: none; }
.home-chips { display: flex; flex-wrap: wrap; gap: 5px; margin: 8px 0 0; }
.home-preview .home-chips { flex-wrap: wrap; gap: 5px; overflow: visible; }
.home-chip { background: var(--chip); color: #fff; border-radius: 999px; padding: 2px 7px; font-size: 10px; font-weight: 700; white-space: nowrap; }
.home-chip b { font-size: 11px; }
.home-preview-go { margin: 8px 0 0; padding-top: 8px; border-top: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-weight: 800; font-size: 13px; }
.home-preview-go a { color: var(--c); text-decoration: none; }
.home-preview-go small { font-weight: 500; color: #9a9aa3; font-size: 11px; text-align: right; line-height: 1.3; }
.home-preview.home-preview--tight .home-preview-quote { font-size: 15px; }
.home-preview.home-preview--tight { padding: 9px 12px 8px; }
.home-leader { position: absolute; left: 0; top: 0; z-index: 5; width: ${HOME_SCENE_W}px; height: ${HOME_SCENE_H}px; pointer-events: none; overflow: visible; }
.home-leader .home-preview-connector { fill: none; stroke-width: 1.5; stroke-dasharray: 2 4; stroke-linecap: round; opacity: 0; transition: opacity .18s ease; }
.home-leader .home-preview-dot { opacity: 0; transition: opacity .18s ease; }
html.home-focus .home-index { opacity: 0; visibility: hidden; pointer-events: none; }
html.home-focus .home-node:not(.is-active) { opacity: .45; filter: saturate(.55); }
html.home-focus .home-node.is-active .home-avatar { box-shadow: 0 0 0 5px #fff, 0 0 0 8px var(--c), 0 0 0 18px color-mix(in srgb, var(--c) 18%, transparent), 0 24px 50px rgba(17,17,17,.2); }
html.home-focus .path-main { opacity: .45; }
html.home-focus .path-tail { opacity: .45; }
html.home-focus .path-dot:not(.is-active), html.home-focus .path-stem:not(.is-active) { opacity: .45; }
html.home-focus .home-leader .home-preview-connector { opacity: 0.82; }
html.home-focus .home-leader .home-preview-dot { opacity: 1; }
.home-mobile-path { display: none; }
.home-foot { flex-shrink: 0; border-top: 1px solid #e5e5e5; background: rgba(255,255,255,.9); font-size: 13px; color: #444; }
.home-foot-inner { max-width: 1320px; margin: 0 auto; padding: 14px 24px; display: flex; flex-wrap: wrap; gap: 12px 28px; align-items: center; justify-content: space-between; }
.home-foot-principles { display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; flex: 1; min-width: 200px; }
.home-foot-principles b { font-weight: 600; color: #222; }
.home-foot-meta { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0; margin: 0; }
.home-foot-meta a { color: #1E7BFF; font-weight: 700; text-decoration: none; }
.home-foot-license { white-space: nowrap; }
.home-foot-cta { white-space: nowrap; word-break: keep-all; line-break: strict; }
.home-foot-cta::before { content: "·"; margin: 0 6px; color: #666; font-weight: 400; }
.home-mobile-stat-unit { display: inline-flex; align-items: baseline; white-space: nowrap; max-width: 100%; }
.home-mobile-stat-unit--sep::before { content: "·"; margin: 0 0.35em; opacity: 0.55; font-weight: 400; }
.home-mobile-stat { white-space: nowrap; }
.home-mobile-stats-break { flex-basis: 100%; width: 0; height: 0; overflow: hidden; pointer-events: none; }
.home-reveal { opacity: 0; transform: translateY(12px); }
html.home-ready .home-reveal { animation: homeIn .7s ease forwards; }
html.home-ready .home-reveal.d1 { animation-delay: .08s; }
html.home-ready .home-reveal.d2 { animation-delay: .16s; }
html.home-ready .home-reveal.d3 { animation-delay: .24s; }
@keyframes homeIn { to { opacity: 1; transform: none; } }
@keyframes pathDraw { from { stroke-dashoffset: var(--path-len); } to { stroke-dashoffset: 0; } }
html.home-animate .path-main { stroke-dasharray: var(--path-len); stroke-dashoffset: var(--path-len); animation: pathDraw 1.4s ease-out forwards; }
@media (min-width: 761px) {
  body { height: 100vh; max-height: 100vh; overflow: hidden; }
  .home-foot { margin-top: 0; }
  .home-nodes { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
  .home-nodes .home-node { pointer-events: auto; }
  .home-node { left: var(--nx); top: var(--ny); transform: translateX(-50%); width: 150px; height: 150px; }
  .home-node-body { display: block; }
}
@media (min-width: 761px) and (max-width: 1100px) {
  .home-index, .home-preview-wrap, .home-leader { display: none; }
  .home-hero { width: 640px; }
  .home-title { font-size: 44px; }
}
@media (max-width: 760px) {
  body { height: auto; max-height: none; overflow-x: hidden; }
  .home-main { overflow: visible; }
  .home-scene-fit { display: block; overflow: visible; flex: none; height: auto !important; min-height: 0 !important; }
  .home-scene { width: auto; height: auto; transform: none !important; }
  .home-wash { display: none; }
  .home-hero { position: relative; left: auto; top: auto; width: auto; padding: 24px 16px 8px; }
  .home-index, .home-path-stage, .home-path-svg, .home-leader, .home-preview-wrap, .home-scene .home-nodes { display: none; }
  .home-mobile-path { display: block; }
  .home-mobile-path { display: block; position: relative; padding: 8px 16px 24px 0; margin-left: 8px; }
  .home-mobile-path::before { content: ""; position: absolute; left: 22px; top: 48px; bottom: 32px; width: 3px; background: linear-gradient(180deg,#FF6A13,#00B8A9 33%,#1E7BFF 66%,#FF2D78); border-radius: 4px; z-index: 0; }
  .home-node { position: relative; left: auto !important; top: auto !important; transform: none; display: grid; grid-template-columns: 72px minmax(0, 1fr); column-gap: 14px; row-gap: 4px; align-items: start; margin: 0 0 26px 36px; width: auto; height: auto; max-width: calc(100% - 40px); }
  .home-node::before { content: ""; position: absolute; left: -18px; top: 30px; width: 10px; height: 10px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 3px #fff; z-index: 1; }
  .home-avatar { grid-column: 1; grid-row: 1 / span 6; width: 72px; height: 72px; box-shadow: 0 0 0 3px #fff, 0 0 0 5px var(--c); }
  .home-avatar img { transform: scale(var(--avatar-scale, 1)); transform-origin: center 22%; }
  .home-node-no { right: auto; left: 48px; top: -2px; width: 24px; height: 24px; font-size: 10px; z-index: 2; grid-column: 1; grid-row: 1; }
  .home-node-yr { grid-column: 2; grid-row: 1; position: static; transform: none; margin: 0; font-size: 13px; letter-spacing: .08em; white-space: normal; }
  .home-node-yr small { display: inline; margin-left: 6px; }
  .home-node-body { grid-column: 2; grid-row: 2 / span 5; display: block; min-width: 0; }
  .home-node-cap { position: static; transform: none; text-align: left; white-space: normal; top: auto; }
  .home-node-name { font-size: 18px; }
  .home-node-en { font-size: 10px; word-break: break-word; }
  .home-node-pillar { font-size: 17px; margin-top: 6px; }
  .home-node .home-mobile-stats { display: inline-flex; flex-wrap: wrap; align-items: baseline; column-gap: 0; row-gap: 0.12em; margin: 8px 0 0; font-size: 11.5px; color: #5f5f66; line-height: 1.45; letter-spacing: -0.01em; overflow: visible; max-width: 100%; }
  html[data-lang="en"] .home-node .home-mobile-stats { font-size: 10.5px; letter-spacing: -0.02em; }
  .home-foot-meta { flex-direction: column; align-items: flex-start; gap: 6px; }
  .home-foot-cta::before { content: none; margin: 0; }
  .home-node .home-go { display: block; margin-top: 10px; font-weight: 800; color: var(--c); font-size: 14px; }
}
@media (max-width: 900px) {
  .header-row { gap: 12px; padding: 12px 16px; }
  .github-link { font-size: 12px; flex-shrink: 0; }
}
@media (max-width: 420px) {
  .header-row { gap: 8px; padding: 10px 12px; flex-wrap: nowrap; }
  .header-row .crumb { display: none; }
  .header-row .brand { white-space: nowrap; flex-shrink: 0; font-size: 15px; }
  .header-row .lang-toggle { flex-shrink: 0; }
  .lang-toggle button { white-space: nowrap; padding: 4px 9px; font-size: 12px; line-height: 1.2; }
  .header-row .github-link { white-space: nowrap; flex-shrink: 0; margin-left: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .home-reveal { opacity: 1; transform: none; animation: none !important; }
  html.home-animate .path-main { animation: none; stroke-dashoffset: 0; }
}
</style>
</head>
<body>
<header class="app-header">
  <div class="header-row">
    <a class="brand" href="./">People Atlas</a>
    <p class="crumb">${bi("人物路径", "Narrative path")}</p>
    <div class="lang-toggle" role="group" aria-label="Language">
      <button type="button" id="lang-zh" aria-pressed="true">中文</button>
      <button type="button" id="lang-en" aria-pressed="false">EN</button>
    </div>
    <a class="github-link" href="https://github.com/${REPO}">GitHub</a>
  </div>
</header>
<main class="home-main">
  <div class="home-scene-fit">
    <div class="home-scene" id="home-scene">
      <div class="home-wash" aria-hidden="true"></div>
      <section class="home-hero home-reveal d1">
        <p class="home-eyebrow"><i aria-hidden="true"></i>${bi("PEOPLE ATLAS · 人物知识库", "PEOPLE ATLAS · People index")}</p>
        <h1 class="home-title home-h1"><span class="home-title-line">${bi("四位人物，", "Four figures,")}</span><em><span class="home-title-gradient">${bi("一条思想的路径", "one path of thought")}</span></em></h1>
        <p class="home-lede">${bi("从价值投资到多元思维，从产品直觉到第一性原理。沿着这条路，读他们的公开履历、投资与本人文字，每一条都注明出处。", "From value investing to a latticework of models, from product intuition to first principles—along this path you can read their public timelines, investments, and writings, each note tied to a source.")}</p>
        <div class="home-pillars home-reveal d2">${pillarSpans}</div>
      </section>
      <aside class="home-index home-reveal d2" aria-label="${escapeHtml("按路径顺序")}">
        <p class="home-index-cap">${bi("按路径顺序", "Path order")}</p>
        ${indexRows}
      </aside>
      <div class="home-preview-wrap" aria-live="polite">${previews}</div>
      <svg class="home-leader" viewBox="0 0 ${HOME_SCENE_W} ${HOME_SCENE_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="home-preview-connector" d=""></path><circle class="home-preview-dot" r="3" cx="0" cy="0" fill="#00B8A9" opacity="0"/></svg>
      <section class="home-path-stage" aria-hidden="true">${pathSvg}</section>
      <div class="home-nodes">${nodes}</div>
    </div>
  </div>
  <div class="home-mobile-path" aria-label="人物叙事路径">${mobileNodes}</div>
</main>
<footer class="home-foot">
  <div class="home-foot-inner">
    <div class="home-foot-principles">
      <b>${bi("逐条注明出处", "Source every note")}</b>
      <span>${bi("优先一手来源", "Primary sources first")}</span>
      <span>${bi("说法不一致时，各方说法与出处并列，不替它们下结论", "When sources disagree, their claims and citations sit side by side—we do not decide for them.")}</span>
    </div>
    <p class="home-foot-meta"><span class="home-foot-license"><a href="https://github.com/${REPO}/blob/main/LICENSE">CC BY 4.0</a> · <a href="https://github.com/${REPO}">${REPO}</a></span><span class="home-foot-cta">${bi("欢迎一起补充与纠错", "Contributions and corrections welcome")}</span></p>
  </div>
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

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const nodes = [...document.querySelectorAll('.home-scene .home-nodes .home-node')];
const previews = [...document.querySelectorAll('.home-preview')];
const previewWrap = document.querySelector('.home-preview-wrap');
const leader = document.querySelector('.home-leader');
const connector = leader ? leader.querySelector('.home-preview-connector') : null;
const pathMain = document.querySelector('.path-main');
let activeId = null;

function homeScale() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--home-scale').trim();
  const n = parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function nodeHitRects() {
  const parts = [];
  nodes.forEach((node) => {
    node.querySelectorAll('.home-node-yr, .home-avatar, .home-node-no, .home-node-cap').forEach((el) => {
      parts.push(el.getBoundingClientRect());
    });
  });
  return parts;
}

function heroHitRectsSimple() {
  const hero = document.querySelector('.home-hero');
  if (!hero) return [];
  const title = hero.querySelector('.home-h1') || hero.querySelector('.home-title');
  const bits = [hero.querySelector('.home-eyebrow'), title, hero.querySelector('.home-lede'), hero.querySelector('.home-pillars')];
  return bits.filter(Boolean).map((el) => el.getBoundingClientRect());
}

function rectsIntersect(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function cardLayoutOk(card) {
  const cr = card.getBoundingClientRect();
  const chipOverflow = [...card.querySelectorAll('.home-chip')].some((chip) => {
    const r = chip.getBoundingClientRect();
    return r.right > cr.right + 1 || r.left < cr.left - 1;
  });
  if (chipOverflow) return false;
  const blockers = [...nodeHitRects(), ...heroHitRectsSimple()];
  return !blockers.some((nr) => rectsIntersect(cr, nr));
}

function placePreviewCard(card) {
  if (!previewWrap || !card) return false;
  card.classList.remove('home-preview--tight');
  card.querySelector('.home-preview-src')?.classList.remove('is-hidden');
  const yrTops = nodes
    .map((n) => n.querySelector('.home-node-yr'))
    .filter(Boolean)
    .map((el) => el.getBoundingClientRect().top);
  const minYrTop = yrTops.length ? Math.min(...yrTops) : 99999;
  const margin = 16;
  const scale = homeScale();
  const wrapRect = previewWrap.getBoundingClientRect();
  const maxBottomClient = minYrTop - margin;
  const topsScene = [20, 18, 24, 22];
  const widths = [470, 455, 440, 420];
  const maxHScene = 230;
  const leftsScene = [724, 715, 708, 700];
  const tries = [];
  topsScene.forEach((topScene) => {
    leftsScene.forEach((leftScene) => {
      widths.forEach((widthScene) => {
        tries.push({ topScene, leftScene, w: widthScene, tight: false, hideSrc: false });
        tries.push({ topScene, leftScene, w: widthScene - 20, tight: true, hideSrc: false });
      });
    });
    tries.push({ topScene, leftScene: 715, w: 400, tight: true, hideSrc: true });
  });
  const applyTry = (t) => {
    card.classList.toggle('home-preview--tight', t.tight);
    const src = card.querySelector('.home-preview-src');
    if (src) src.classList.toggle('is-hidden', t.hideSrc);
    card.style.left = t.leftScene + 'px';
    card.style.right = 'auto';
    card.style.top = t.topScene + 'px';
    card.style.width = t.w + 'px';
    const topClient = wrapRect.top + t.topScene * scale;
    const maxHClient = Math.max(64, maxBottomClient - topClient);
    const hScene = Math.min(maxHScene, maxHClient / scale);
    card.style.setProperty('--preview-max-h', hScene + 'px');
    card.style.maxHeight = hScene + 'px';
  };
  for (const t of tries) {
    applyTry(t);
    const cr = card.getBoundingClientRect();
    if (cr.bottom > maxBottomClient + 0.5) continue;
    if (cardLayoutOk(card)) return true;
  }
  applyTry({ topScene: 18, leftScene: 700, w: 380, tight: true, hideSrc: true });
  return cardLayoutOk(card);
}

function drawPreviewConnector(node, card) {
  if (!node || !card || !connector || !leader) return;
  const toSvg = (clientX, clientY) => {
    const pt = leader.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const inv = leader.getScreenCTM();
    if (!inv) return { x: clientX, y: clientY };
    return pt.matrixTransform(inv.inverse());
  };
  const nr = node.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  const sx = cr.left + 24;
  const sy = cr.bottom - 10;
  const ex = nr.left + nr.width / 2;
  const ey = nr.top + 12;
  const start = toSvg(sx, sy);
  const end = toSvg(ex, ey);
  const c1 = toSvg(sx + (ex - sx) * 0.18, sy + Math.max(36, (ey - sy) * 0.45));
  const c2 = toSvg(ex - 24, ey - 42);
  connector.setAttribute(
    'd',
    'M' + start.x + ' ' + start.y + ' C ' + c1.x + ' ' + c1.y + ', ' + c2.x + ' ' + c2.y + ', ' + end.x + ' ' + end.y,
  );
  const stroke = getComputedStyle(node).getPropertyValue('--c').trim() || '#00B8A9';
  connector.setAttribute('stroke', stroke);
  connector.style.stroke = stroke;
  const dot = leader.querySelector('.home-preview-dot');
  if (dot) {
    dot.setAttribute('cx', String(end.x));
    dot.setAttribute('cy', String(end.y));
    dot.setAttribute('fill', connector.style.stroke || '#00B8A9');
  }
}

function showPreview(id) {
  if (!previewWrap || window.matchMedia('(max-width: 1100px)').matches) return;
  activeId = id;
  document.documentElement.classList.add('home-focus');
  nodes.forEach((n) => n.classList.toggle('is-active', n.dataset.person === id));
  document.querySelectorAll('.path-dot, .path-stem').forEach((el) => {
    const idx = previews.find((p) => p.dataset.person === id)?.dataset.idx;
    el.classList.toggle('is-active', el.dataset.idx === idx);
  });
  previews.forEach((p) => { p.hidden = p.dataset.person !== id; });
  const node = nodes.find((n) => n.dataset.person === id);
  const card = previews.find((p) => p.dataset.person === id);
  if (card) placePreviewCard(card);
  if (node && card) drawPreviewConnector(node, card);
}
function clearPreview() {
  activeId = null;
  document.documentElement.classList.remove('home-focus');
  nodes.forEach((n) => n.classList.remove('is-active'));
  document.querySelectorAll('.path-dot, .path-stem').forEach((el) => el.classList.remove('is-active'));
  previews.forEach((p) => {
    p.hidden = true;
    p.classList.remove('home-preview--tight');
    p.querySelector('.home-preview-src')?.classList.remove('is-hidden');
  });
}
nodes.forEach((node) => {
  node.addEventListener('mouseenter', () => showPreview(node.dataset.person));
  node.addEventListener('focus', () => showPreview(node.dataset.person));
  node.addEventListener('mouseleave', (e) => {
    if (!previewWrap.contains(e.relatedTarget)) clearPreview();
  });
});
if (previewWrap) {
  previewWrap.addEventListener('mouseleave', (e) => {
    if (![...nodes].some((n) => n.contains(e.relatedTarget))) clearPreview();
  });
  previews.forEach((p) => {
    p.addEventListener('mouseenter', () => showPreview(p.dataset.person));
  });
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') clearPreview(); });

if (pathMain && !reduceMotion) {
  const len = pathMain.getTotalLength();
  pathMain.style.setProperty('--path-len', len);
  document.documentElement.classList.add('home-animate');
}
document.documentElement.classList.add('home-ready');

function fitHomeScene() {
  const fit = document.querySelector('.home-scene-fit');
  if (window.matchMedia('(max-width: 760px)').matches) {
    document.documentElement.style.removeProperty('--home-scale');
    if (fit) fit.style.removeProperty('height');
    return;
  }
  const header = document.querySelector('.app-header');
  const foot = document.querySelector('.home-foot');
  const gap = 24;
  const headerH = header ? header.offsetHeight : 64;
  const footH = foot ? foot.offsetHeight : 56;
  const availH = window.innerHeight - headerH - footH - gap;
  const availW = window.innerWidth;
  let scale = Math.min(availW / ${HOME_SCENE_W}, availH / ${HOME_SCENE_FIT_H}, 1);
  for (let i = 0; i < 12 && foot; i++) {
    document.documentElement.style.setProperty('--home-scale', String(scale));
    if (fit) fit.style.height = String(Math.ceil(${HOME_SCENE_FIT_H} * scale)) + 'px';
    const footTop = foot.getBoundingClientRect().top;
    const pillarBottoms = [...document.querySelectorAll('.home-scene .home-node-pillar')].map((el) =>
      el.getBoundingClientRect().bottom,
    );
    const minGap = pillarBottoms.length ? Math.min(...pillarBottoms.map((b) => footTop - b)) : 999;
    if (minGap >= 24) break;
    scale = Math.max(0.72, scale - 0.012);
  }
  document.documentElement.style.setProperty('--home-scale', String(scale));
  if (fit) fit.style.height = String(Math.ceil(${HOME_SCENE_FIT_H} * scale)) + 'px';
  if (activeId) {
    const card = previews.find((p) => p.dataset.person === activeId);
    const node = nodes.find((n) => n.dataset.person === activeId);
    if (card && !card.hidden) {
      placePreviewCard(card);
      if (node) drawPreviewConnector(node, card);
    }
  }
}
fitHomeScene();
window.addEventListener('resize', fitHomeScene);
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
  assert(homeHtml.includes("<title>人物路径 · People Atlas</title>"), "home title drifted");
  assert(homeHtml.includes("从价值投资到多元思维，从产品直觉到第一性原理"), "home lede drifted");
  assert(homeHtml.includes("From value investing to a latticework of models"), "home English lede drifted");
  assert(homeHtml.includes("逐条注明出处"), "home principles missing");
  assert(homeHtml.includes("按路径顺序"), "home path index missing");
  assert(homeHtml.includes("价值投资") && homeHtml.includes("多元思维") && homeHtml.includes("产品直觉") && homeHtml.includes("第一性原理"), "home pillars missing");
  assert(homeHtml.includes("Value investing") && homeHtml.includes("Latticework of models"), "home English pillars missing");
  assert(homeHtml.includes("偶尔，成功的投资需要按兵不动"), "Munger hover quote missing");
  assert(homeHtml.includes("Our goal is to find an outstanding business at a sensible price"), "Buffett hover quote missing");
  assert(homeHtml.includes(">阅读<") && homeHtml.includes(">Read<"), "home entry is not 阅读 / Read");
  assert(homeHtml.includes("--card:#FF6A13") && homeHtml.includes("--card:#00B8A9") && homeHtml.includes("--card:#1E7BFF") && homeHtml.includes("--card:#FF2D78"), "home cards lost their distinct accents");
  assert(homeHtml.includes("steve-jobs/") && homeHtml.includes("elon-musk/"), "home is missing Jobs or Musk");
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
  assert(fs.existsSync(path.join(siteDir, "check-home.mjs")), "home hover check script missing");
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
