/**
 * Build data JSON for the interactive Warren Buffett page from repository markdown.
 * This script reads from warren-buffett/parts and outputs a JSON file.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontMatter, parseTimeline } from "./markdown.mjs";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(siteDir, "..");

function read(rel) {
  return fs.readFileSync(path.join(repoRoot, rel), "utf8");
}

function exists(rel) {
  return fs.existsSync(path.join(repoRoot, rel));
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

/**
 * Build timeline data from timeline.md
 */
function buildTimelineData() {
  const rel = "warren-buffett/parts/timeline/timeline.md";
  const raw = read(rel);
  const parsed = parseTimeline(parseFrontMatter(raw).body.replace(/^#[ \t]+[^\n]*\n+/, ""));
  
  return {
    count: parsed.events.length,
    events: parsed.events.map((event, index) => ({
      id: index + 1,
      date: event.date,
      year: event.year,
      title: event.fields.zhTitle || event.date,
      titleEn: event.fields.enTitle || event.fields.zhTitle || event.date,
      note: event.fields.zhNote || "",
      noteEn: event.fields.enNote || "",
      source: event.fields.source || "",
      extra: event.fields.extra || []
    }))
  };
}

/**
 * Build investments data from parts/investments/companies/*.md
 * Holding spans come from spans.json (not scraped from prose).
 */
function buildInvestmentsData() {
  const spansPath = path.join(repoRoot, "warren-buffett/parts/investments/spans.json");
  const spansData = JSON.parse(fs.readFileSync(spansPath, "utf8"));

  const files = listMd("warren-buffett/parts/investments/companies");
  const slugs = files.map((file) => path.posix.basename(file, ".md"));
  const spanKeys = Object.keys(spansData);
  const missing = slugs.filter((slug) => !spansData[slug]);
  const extra = spanKeys.filter((slug) => !slugs.includes(slug));
  if (missing.length || extra.length) {
    throw new Error(
      `spans.json mismatch. missing=[${missing.join(", ")}] extra=[${extra.join(", ")}]`
    );
  }

  const investments = files.map((file) => {
    const slug = path.posix.basename(file, ".md");
    const spanInfo = spansData[slug];
    if (!spanInfo || !Array.isArray(spanInfo.segments) || spanInfo.segments.length === 0) {
      throw new Error(`Missing spans data for ${slug} - add to warren-buffett/parts/investments/spans.json`);
    }

    const raw = read(file);
    const parsed = parseFrontMatter(raw);
    
    // Use structured spans data
    const firstStart = Math.min(...spanInfo.segments.map(seg => seg[0]));
    
    return {
      id: slug,
      name: spanInfo.name,
      nameEn: parsed.data.name_en || parsed.data.company_en || spanInfo.name,
      status: spanInfo.status,
      statusEn: spanInfo.status === "持有中" ? "Held" : spanInfo.status === "已退出" ? "Exited" : "Unclear",
      segments: spanInfo.segments,
      firstStart,
      body: parsed.body
    };
  });

  return {
    count: investments.length,
    investments: investments.sort((a, b) => a.firstStart - b.firstStart)
  };
}

/**
 * Build letters data from parts/letters/years/*.md
 */
function buildLettersData() {
  const files = listMd("warren-buffett/parts/letters/years");
  const letters = files.map((file) => {
    const raw = read(file);
    const parsed = parseFrontMatter(raw);
    const year = parseInt(path.posix.basename(file, ".md"), 10);
    
    // Link text is itself a URL: [https://…html](https://…html). Stop at "]"
    // so the href is only the first URL, not "url](url".
    const pdfMatch = raw.match(/https:\/\/www\.berkshirehathaway\.com\/letters\/[^\]\s)]+/);
    const signedMatch = raw.match(/日期\s+([A-Za-z]+ \d{1,2}, \d{4})/) || raw.match(/署名日期[：:\s]*(\d{4}-\d{2}-\d{2})/);
    const pdfUrl = pdfMatch ? pdfMatch[0] : "";
    if (!/^https:\/\/www\.berkshirehathaway\.com\/letters\/[^\]\s)]+$/.test(pdfUrl)) {
      throw new Error(`Letter ${year} official URL is not a clean Berkshire link: ${pdfUrl}`);
    }
    return {
      year,
      hasNote: parsed.body.trim().length > 100,
      pdfUrl,
      signed: signedMatch ? signedMatch[1] : "",
      quotes: extractQuotes(parsed.body)
    };
  });

  const letter2025 = letters.find((letter) => letter.year === 2025);
  if (!letter2025 || !String(letter2025.signed).includes("2026")) {
    throw new Error("Missing the fiscal-2025 shareholder letter signed in 2026");
  }

  return {
    count: letters.length,
    letters
  };
}

function extractQuotes(body) {
  const quotes = [];
  const lines = body.split("\n");
  let currentQuote = null;
  
  for (const line of lines) {
    if (line.startsWith("> ")) {
      if (!currentQuote) {
        currentQuote = { en: "", zh: "" };
      }
      currentQuote.en += line.slice(2) + " ";
    } else if (line.startsWith("译文：")) {
      if (currentQuote) {
        currentQuote.zh = line.slice(3);
        quotes.push(currentQuote);
        currentQuote = null;
      }
    }
  }
  
  return quotes.slice(0, 3); // Max 3 quotes per letter
}

/**
 * Build people data from parts/people/profiles/*.md
 * Group people by role type (inferred from role field with explicit mappings)
 */
function buildPeopleData() {
  const portraitPath = path.join(repoRoot, "warren-buffett/assets/portraits/people/PORTRAITS.json");
  const portraits = JSON.parse(fs.readFileSync(portraitPath, "utf8"));
  for (const [slug, info] of Object.entries(portraits)) {
    if (!info || !info.file || !info.source || !info.license || !info.credit) {
      throw new Error(`Portrait ${slug} is missing file, source, license, or credit`);
    }
    const rel = `warren-buffett/assets/portraits/people/${info.file}`;
    if (!exists(rel)) throw new Error(`Portrait file missing: ${rel}`);
  }

  const files = listMd("warren-buffett/parts/people/profiles");
  
  // Explicit group mappings by slug
  const groupMap = {
    "benjamin-graham": 0,
    "charlie-munger": 0,
    "walter-schloss": 0,
    "bill-ruane": 0,
    
    "greg-abel": 1,
    "ajit-jain": 1,
    "ted-weschler": 1,
    "todd-combs": 1,
    "lou-simpson": 1,
    
    "thomas-murphy": 2,
    "katharine-graham": 2,
    "don-keough": 2,
    "rose-blumkin": 2,
    
    "susan-t-buffett": 3,
    "howard-g-buffett": 3,
    "bill-gates": 3,
    "carol-loomis": 3,
    "walter-scott-jr": 3,
    "joe-rosenfield": 3,
    "david-s-gottesman": 3
  };
  
  const people = files.map((file) => {
    const raw = read(file);
    const parsed = parseFrontMatter(raw);
    const slug = path.posix.basename(file, ".md");
    const h1 = (parsed.body.match(/^#\s+(.+)$/m) || [])[1] || slug;
    
    const role = parsed.data.role || "";
    
    // Use explicit mapping first, then infer from role keywords
    let group = groupMap[slug];
    if (group === undefined) {
      group = 3; // default: friends/family
      if (role.includes("老师") || role.includes("合伙人") && !role.includes("首席")) group = 0;
      else if (role.includes("副主席") || role.includes("首席") || role.includes("经理") || role.includes("投资")) group = 1;
      else if (role.includes("企业家") || role.includes("创始") || role.includes("CEO") && slug !== "greg-abel") group = 2;
    }
    
    const portrait = portraits[slug] || null;
    return {
      id: slug,
      name: parsed.data.name_zh || h1,
      nameEn: parsed.data.name_en || h1,
      group,
      groupName: ["老师与合伙人", "经营与投资团队", "合作过的企业家", "朋友与家人"][group],
      relation: role,
      relationEn: role,
      portrait: portrait
        ? {
            src: `assets/portraits/people/${portrait.file}`,
            source: portrait.source,
            license: portrait.license,
            credit: portrait.credit
          }
        : null,
      body: parsed.body
    };
  });

  return {
    count: people.length,
    people: people.sort((a, b) => a.group - b.group || a.name.localeCompare(b.name))
  };
}

/**
 * Build network data from parts/network/network.json
 */
function buildNetworkData() {
  const raw = read("warren-buffett/parts/network/network.json");
  const data = JSON.parse(raw);
  
  return {
    nodes: data.nodes || [],
    edges: data.edges || [],
    meta: data.meta || {}
  };
}

/**
 * Build talks data from parts/talks/INDEX.md tables
 * Includes: 伯克希尔年度股东大会 + 已整理的访谈 + 已核实但未写专文的访谈
 * Excludes: 尚未核实视频链接 section
 */
function buildTalksData() {
  const indexRaw = read("warren-buffett/parts/talks/INDEX.md");
  const eventFiles = listMd("warren-buffett/parts/talks/events");
  const eventSlugs = new Set(eventFiles.map(f => path.posix.basename(f, ".md")));
  
  const talks = [];
  
  // Parse markdown tables from INDEX.md
  // Look for sections: 伯克希尔年度股东大会, 已整理的访谈, 已核到出处、尚未单独整理的访谈
  const sections = [
    { heading: "伯克希尔年度股东大会", type: "股东大会" },
    { heading: "已整理的访谈", type: "访谈" },
    { heading: "已核到出处、尚未单独整理的访谈", type: "访谈" }
  ];
  
  for (const section of sections) {
    // Find section and its table
    const sectionMatch = indexRaw.match(new RegExp(`##\\s*${section.heading}[\\s\\S]*?\\n\\|[^\\n]+\\n\\|[-\\s:|]+\\n([\\s\\S]*?)(?=\\n##|\\n\\n##|$)`));
    if (!sectionMatch) continue;
    
    const tableRows = sectionMatch[1].trim().split('\n').filter(line => line.startsWith('|'));
    
    for (const row of tableRows) {
      const cells = row.split('|').map(c => c.trim()).filter(c => c);
      if (cells.length < 3) continue;
      
      // Cells: 日期, 场合, 类型, 官方视频, 文字稿, 已有整理
      const dateRaw = cells[0] || "";
      const venueRaw = cells[1] || "";
      
      // Skip rows where date cell doesn't start with valid YYYY-MM-DD
      // (filters out catch-all notes like "2023-04-12 之外，档案...")
      if (!dateRaw.match(/^\s*\d{4}-\d{2}-\d{2}(\s*[（(]|$)/)) continue;
      
      const date = cleanMarkdown(dateRaw);
      const venueText = cleanMarkdown(venueRaw);
      const video = firstMarkdownLink(cells[3] || "");
      const venue = escapeHtml(venueText);
      const embedId = officialEmbedId(date, venueText);
      const hasNote = cells[5] ? cells[5].includes('✓') : false;
      
      // Create slug from date
      const slug = date.replace(/[^0-9-]/g, '').slice(0, 10) || `talk-${talks.length}`;
      
      talks.push({
        id: slug,
        date,
        venue,
        videoUrl: video ? video.url : "",
        videoLabel: video ? video.text : "",
        embedUrl: embedId ? `https://www.youtube.com/embed/${embedId}` : "",
        type: section.type,
        typeEn: section.type === "股东大会" ? "Annual Meeting" : "Interview",
        hasNote,
        hasEventFile: eventSlugs.has(slug)
      });
    }
  }
  
  const embedded = talks.filter(t => t.embedUrl);
  if (embedded.length !== 5) {
    throw new Error(`Expected 5 official embeddable talks, got ${embedded.length}`);
  }
  if (talks.some(t => String(t.embedUrl).includes("rkg1TUhupAA"))) {
    throw new Error("Refusing the unofficial Buffett Online video");
  }

  return {
    count: talks.length,
    talks: talks.sort((a, b) => b.date.localeCompare(a.date)),
    meetings: talks.filter(t => t.type === "股东大会").length,
    interviews: talks.filter(t => t.type === "访谈").length
  };
}

// CNBC Television channel videos already checked against
// https://www.youtube.com/@CNBCtelevision. Other rows stay as outbound links.
function officialEmbedId(date, venue) {
  const day = String(date).slice(0, 10);
  const rows = [
    ["2026-05-02", "阿贝尔作为首席执行官主持", "mGbVNMchrmQ"],
    ["2026-05-02", "年会当天访谈", "QQOWQcnNmr0"],
    ["2025-05-03", "伯克希尔年会", "j1vGFpd49wM"],
    ["2024-05-04", "伯克希尔年会", "X3wLdzddRtI"],
    ["2023-05-06", "伯克希尔年会", "Dv97-S9ZL-8"]
  ];
  const hit = rows.find(([d, hint]) => day === d && venue.includes(hint));
  return hit ? hit[2] : "";
}

function cleanMarkdown(text) {
  // Remove markdown links: [text](url) → text
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
}

function firstMarkdownLink(text) {
  const match = String(text).match(/\[([^\]]+)\]\((https?:[^)\s]+)\)/);
  return match ? { text: match[1], url: match[2] } : null;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(text) {
  return escapeHtml(text).replace(/"/g, "&quot;");
}

/**
 * Build lunches data from parts/lunches/auctions/*.md
 * Data is in markdown list format, not front matter
 * Note: 2026-seat-at-the-table is excluded (separate event, not part of the original 21-dinner series)
 */
function buildLunchesData() {
  const files = listMd("warren-buffett/parts/lunches/auctions");
  const lunches = files
    .filter(file => !file.includes("2026-seat-at-the-table")) // Exclude 2026 separate event
    .map((file) => {
      const raw = read(file);
      const parsed = parseFrontMatter(raw);
      const filename = path.posix.basename(file, ".md");
      
      // Extract year from filename
      const yearMatch = filename.match(/^(\d{4})/);
      const year = yearMatch ? parseInt(yearMatch[1], 10) : 0;
      
      // Parse amount from markdown list (e.g., "- 得标价（美元）：4,567,888")
      const amountMatch = raw.match(/得标价[^：]*：[^\d]*([\d,]+)/);
      const amount = amountMatch ? parseInt(amountMatch[1].replace(/,/g, ""), 10) : 0;
      
      const winnerMatch = raw.match(/^- 得主：([^\n]+)/m);
      const winner = winnerMatch ? cleanMarkdown(winnerMatch[1]) : "";
      const venueMatch = raw.match(/^- 约定或实际用餐地点：([^\n]+)/m);
      const venue = venueMatch ? cleanMarkdown(venueMatch[1]) : "";
      if (!winner) throw new Error(`Lunch ${filename} is missing 得主`);
      if (!venue) throw new Error(`Lunch ${filename} is missing 用餐地点`);
      if (!amount) throw new Error(`Lunch ${filename} is missing 得标价`);

      const photo = LUNCH_PHOTOS[year] || null;
      if (photo && !photo.source) throw new Error(`Lunch ${year} photo is missing a source`);
      if (photo && !exists(photo.repoPath)) throw new Error(`Lunch ${year} photo file missing: ${photo.repoPath}`);

      return {
        year,
        amount,
        winner,
        venue,
        beneficiary: "GLIDE Foundation（旧金山）",
        beneficiaryNote: "成交款归旧金山 GLIDE Foundation，用于 Tenderloin 一带的餐饮、住房、医疗和脱贫项目。",
        beneficiarySource: "本库 warren-buffett/parts/lunches/INDEX.md（依据 GLIDE 与 eBay 的说明，以及 https://www.glide.org/a-conversation-with-warren-buffett/ ）",
        photo: photo
          ? {
              src: photo.src,
              source: photo.source,
              license: photo.license,
              credit: photo.credit,
              caption: photo.caption
            }
          : null,
        body: parsed.body
      };
    });

  if (lunches.length !== 21) {
    throw new Error(`Expected 21 Buffett lunches, got ${lunches.length}`);
  }

  return {
    count: lunches.length,
    lunches: lunches.filter(l => l.year > 0 && l.amount > 0),
    total: lunches.reduce((sum, l) => sum + l.amount, 0)
  };
}

const LUNCH_PHOTOS = {
  2007: {
    repoPath: "warren-buffett/assets/lunches/2007-pabrai-spier.jpg",
    src: "assets/lunches/2007-pabrai-spier.jpg",
    source: "https://commons.wikimedia.org/wiki/File:Guy_Spier_with_Mohnish_Pabrai.jpg",
    license: "CC0",
    credit: "AbrahamAumann，Wikimedia Commons，CC0",
    caption: "得主 Mohnish Pabrai 与 Guy Spier 的公开合影，不是 2007 年午餐现场。"
  }
};

/**
 * Main build function
 */
export function buildBuffettData() {
  const timeline = buildTimelineData();
  const investments = buildInvestmentsData();
  const letters = buildLettersData();
  const people = buildPeopleData();
  const network = buildNetworkData();
  const talks = buildTalksData();
  const lunches = buildLunchesData();

  return {
    meta: {
      generatedAt: new Date().toISOString(),
      repository: "yangwenmai/people-atlas",
      person: "warren-buffett"
    },
    stats: {
      age: 96,
      timeline: timeline.count,
      investments: investments.count,
      letters: letters.count,
      people: people.count,
      nodes: network.nodes.length,
      edges: network.edges.length,
      talks: talks.count,
      lunches: lunches.count
    },
    timeline,
    investments,
    letters,
    people,
    network,
    talks,
    lunches
  };
}
