/**
 * Interactive Charlie Munger page data, from charles-munger/ only.
 * Holding marks are read from parts/investments/spans.json.
 * Missing endpoints stay missing: no invented close year, price, or age.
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

function listMd(relDir) {
  const abs = path.join(repoRoot, relDir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((name) => name.endsWith(".md") && !name.startsWith("_"))
    .sort()
    .map((name) => path.posix.join(relDir, name));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineHtml(src) {
  const text = String(src || "");
  const re = /\[([^\]]+)\]\((https?:[^)\s]+)\)/g;
  let out = "";
  let last = 0;
  for (const match of text.matchAll(re)) {
    const index = match.index ?? 0;
    out += escapeHtml(text.slice(last, index));
    out += `<a href="${escapeHtml(match[2])}" target="_blank" rel="noopener">${escapeHtml(match[1])}</a>`;
    last = index + match[0].length;
  }
  out += escapeHtml(text.slice(last));
  return out;
}

function extractQuotes(body) {
  const quotes = [];
  const lines = body.split("\n");
  let current = null;
  for (const line of lines) {
    if (line.startsWith("> ")) {
      if (!current) current = { en: "", zh: "" };
      current.en += `${line.slice(2)} `;
    } else if (line.startsWith("译文：") || line.startsWith("译文:")) {
      if (current) {
        current.zh = line.replace(/^译文[:：]/, "");
        current.en = current.en.trim();
        quotes.push(current);
        current = null;
      }
    }
  }
  return quotes.slice(0, 3);
}

function cleanUrl(raw) {
  const match = String(raw).match(/https?:\/\/[^\s\]<)]+/);
  return match ? match[0] : "";
}

const ERAS = [
  { name: "早年与求学", en: "Early years", span: "1924–1958", from: 1924, to: 1959 },
  { name: "相识与合伙", en: "Meeting and the partnership", span: "1959–1977", from: 1959, to: 1978 },
  { name: "伯克希尔与 Wesco", en: "Berkshire and Wesco", span: "1978–2004", from: 1978, to: 2005 },
  { name: "信件与捐赠", en: "Letters and gifts", span: "2005–2019", from: 2005, to: 2020 },
  { name: "卸任与告别", en: "Stepping back", span: "2020–2024", from: 2020, to: 2025 },
];

function buildInvestmentsData() {
  const spansPath = path.join(repoRoot, "charles-munger/parts/investments/spans.json");
  const spansData = JSON.parse(fs.readFileSync(spansPath, "utf8"));
  const files = listMd("charles-munger/parts/investments/companies");
  const slugs = files.map((file) => path.posix.basename(file, ".md"));
  const spanKeys = Object.keys(spansData);
  const missing = slugs.filter((slug) => !spansData[slug]);
  const extra = spanKeys.filter((slug) => !slugs.includes(slug));
  if (missing.length || extra.length) {
    throw new Error(`spans.json mismatch. missing=[${missing.join(", ")}] extra=[${extra.join(", ")}]`);
  }
  const investments = files.map((file) => {
    const slug = path.posix.basename(file, ".md");
    const hold = spansData[slug];
    if (!hold || !Array.isArray(hold.segments) || hold.segments.length === 0) {
      throw new Error(`Missing spans data for ${slug} — add it to charles-munger/parts/investments/spans.json`);
    }
    const parsed = parseFrontMatter(read(file));
    if (parsed.data.status !== hold.status) {
      throw new Error(`Status drift for ${slug}: file=${parsed.data.status} chart=${hold.status}`);
    }
    for (const seg of hold.segments) {
      if (typeof seg.start !== "number" || !Number.isFinite(seg.start)) {
        throw new Error(`Span for ${slug} is missing a numeric start`);
      }
      if (!(seg.end == null || (typeof seg.end === "number" && Number.isFinite(seg.end)))) {
        throw new Error(`Span for ${slug} has an end that is neither a year nor an open end`);
      }
      if (![0, 1, 2].includes(seg.flag)) {
        throw new Error(`Span for ${slug} has an unknown flag`);
      }
    }
    const firstStart = Math.min(...hold.segments.map((seg) => seg.start));
    return {
      id: slug,
      name: parsed.data.name_zh || slug,
      nameEn: parsed.data.name_en || parsed.data.name_zh || slug,
      status: hold.status,
      statusEn: hold.status === "持有中" ? "Held" : hold.status === "已退出" ? "Exited" : "Unclear",
      segments: hold.segments,
      firstStart,
    };
  });
  return {
    count: investments.length,
    investments: investments.sort((a, b) => a.firstStart - b.firstStart || a.name.localeCompare(b.name, "zh")),
  };
}

function buildTimelineData() {
  const rel = "charles-munger/parts/timeline/timeline.md";
  const parsed = parseTimeline(parseFrontMatter(read(rel)).body.replace(/^#[ \t]+[^\n]*\n+/, ""));
  return {
    count: parsed.events.length,
    events: parsed.events.map((event, index) => ({
      id: index + 1,
      date: event.date,
      year: event.year,
      title: event.fields.zhTitle || event.date,
      titleEn: event.fields.enTitle || event.fields.zhTitle || event.date,
      note: inlineHtml(event.fields.zhNote || ""),
      noteEn: inlineHtml(event.fields.enNote || ""),
      sourceHtml: event.fields.source ? `来源 ${inlineHtml(event.fields.source)}` : "",
    })),
  };
}

const WESCO_EMPTY = {
  read: {
    zh: "开篇和署名页已核对。正文摘句还没有摘进这一页。",
    en: "The opening and the signature page were checked. No passage is excerpted here yet.",
  },
  unread: {
    zh: "这一年的 PDF 挂在 Wesco 官方索引上，全文没有稳定打开，所以这里不摘句子。",
    en: "The official index lists this PDF. The file did not open reliably, so nothing is quoted.",
  },
};

function buildLettersData() {
  const wescoFiles = listMd("charles-munger/parts/letters/wesco");
  const letters = wescoFiles.map((file) => {
    const raw = read(file);
    const year = parseInt(path.posix.basename(file, ".md"), 10);
    const pdfUrl = cleanUrl(raw.match(/https:\/\/berkshirehathaway\.com\/wesco\/cm\d{4}\.pdf/)?.[0] || "");
    if (!/^https:\/\/berkshirehathaway\.com\/wesco\/cm\d{4}\.pdf$/.test(pdfUrl)) {
      throw new Error(`Wesco ${year} is missing a clean official PDF url`);
    }
    const signedMatch = raw.match(/署期：\s*(\d{4}-\d{2}-\d{2})/);
    const unread = /未能稳定|尚未通读/.test(raw);
    const empty = unread ? WESCO_EMPTY.unread : WESCO_EMPTY.read;
    const quotes = extractQuotes(raw);
    return {
      key: `wesco-${year}`,
      year,
      sort: year,
      label: String(year),
      signed: signedMatch ? signedMatch[1] : "",
      pdfUrl,
      headingZh: `${year} 年 Wesco 致股东信${signedMatch ? `，署期 ${signedMatch[1]}` : ""}`,
      headingEn: `Wesco letter for ${year}${signedMatch ? `, dated ${signedMatch[1]}` : ""}`,
      quotes,
      emptyZh: quotes.length ? "" : empty.zh,
      emptyEn: quotes.length ? "" : empty.en,
    };
  });

  const essayFiles = [
    {
      file: "charles-munger/parts/letters/essays/1994-worldly-wisdom.md",
      key: "essay-1994",
      year: 1994,
      sort: 1994.5,
      label: "1994 文章",
      headingZh: "1994 年 USC 讲话的书面稿《世俗智慧》",
      headingEn: "1994 USC talk, the written “worldly wisdom” lesson",
      emptyZh: "这篇只登记了篇名和场合。还没有一份核对过的文本，所以不摘句子，也不放来路不明的链接。",
      emptyEn: "Only the title and the occasion are registered. No checked text, so nothing is quoted and no unverified link is offered.",
    },
    {
      file: "charles-munger/parts/letters/essays/psychology-of-human-misjudgment.md",
      key: "essay-psychology",
      year: null,
      sort: 1994.2,
      label: "误判心理",
      headingZh: "《人类误判心理学》",
      headingEn: "The Psychology of Human Misjudgment",
      emptyZh: "初次发表的日期和版本还没核对。这里只登记篇名，不摘句子，也不编一个年份。",
      emptyEn: "The first publication date and the edition are unchecked. The title is registered, with no quotation and no invented year.",
    },
    {
      file: "charles-munger/parts/letters/essays/2014-vice-chairmans-thoughts.md",
      key: "essay-2014",
      year: 2014,
      sort: 2014,
      label: "2014 专信",
      headingZh: "2014 年《副主席的想法——过去与未来》",
      headingEn: "2014 Vice Chairman’s Thoughts — Past and Future",
      emptyZh: "",
      emptyEn: "",
    },
  ];

  for (const essay of essayFiles) {
    const raw = read(essay.file);
    const pdfUrl = cleanUrl((raw.match(/https:\/\/www\.berkshirehathaway\.com\/SpecialLetters\/[^\]\s)]+/) || [])[0] || "");
    if (essay.key === "essay-2014" && !pdfUrl.startsWith("https://www.berkshirehathaway.com/SpecialLetters/")) {
      throw new Error("2014 Munger essay is missing its Berkshire PDF url");
    }
    if (essay.key !== "essay-2014" && pdfUrl) {
      throw new Error(`${essay.key} should not grow an unverified url`);
    }
    const quotes = extractQuotes(raw);
    letters.push({
      key: essay.key,
      year: essay.year,
      sort: essay.sort,
      label: essay.label,
      signed: "",
      pdfUrl,
      headingZh: essay.headingZh,
      headingEn: essay.headingEn,
      quotes,
      emptyZh: quotes.length ? "" : essay.emptyZh,
      emptyEn: quotes.length ? "" : essay.emptyEn,
    });
  }

  const wesco = letters.filter((item) => item.key.startsWith("wesco-")).length;
  const essays = letters.filter((item) => item.key.startsWith("essay-")).length;
  if (wesco !== 13 || essays !== 3) throw new Error(`Munger writings drifted: wesco ${wesco}, essays ${essays}`);
  return { count: letters.length, letters, wesco, essays };
}

const PEOPLE_GROUPS = [
  { id: 0, name: "长期合伙人", en: "Partner" },
  { id: 1, name: "律师与董事", en: "Law and the board" },
  { id: 2, name: "伯克希尔经营", en: "Berkshire operators" },
  { id: 3, name: "日报与 Wesco", en: "Daily Journal and Wesco" },
];

const PEOPLE_META = {
  "warren-buffett": { group: 0, en: "Longtime business partner" },
  "ronald-l-olson": { group: 1, en: "Named partner at the law firm, and a Berkshire director" },
  "ajit-jain": { group: 2, en: "Named in the 2014 essay for insurance" },
  "greg-abel": { group: 2, en: "Named in the 2014 essay for operations" },
  "gerald-l-salzman": { group: 3, en: "Longtime Daily Journal chief executive, retired 2022-03-22" },
  "steven-myhill-jones": { group: 3, en: "Daily Journal chairman and interim CEO from 2022-03-22" },
  "louis-r-vincenti": { group: 3, en: "Wesco manager named in the 1978 letter" },
};

function buildPeopleData() {
  const files = listMd("charles-munger/parts/people/profiles");
  const people = files.map((file) => {
    const slug = path.posix.basename(file, ".md");
    const meta = PEOPLE_META[slug];
    if (!meta) throw new Error(`No Munger people group for ${slug}`);
    const parsed = parseFrontMatter(read(file));
    const group = PEOPLE_GROUPS[meta.group];
    return {
      id: slug,
      name: parsed.data.name_zh || slug,
      nameEn: parsed.data.name_en || slug,
      group: meta.group,
      groupName: group.name,
      relation: parsed.data.role || "",
      relationEn: meta.en,
      portrait: null,
    };
  });
  return {
    count: people.length,
    people: people.sort((a, b) => a.group - b.group || a.name.localeCompare(b.name, "zh")),
  };
}

function buildNetworkData() {
  const data = JSON.parse(read("charles-munger/parts/network/network.json"));
  const nodes = data.nodes || [];
  const edges = data.edges || [];
  const ids = new Set(nodes.map((node) => node.id));
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new Error(`Munger edge ${edge.from} -> ${edge.to} is missing an endpoint`);
    }
  }
  if (nodes.length !== 27 || edges.length !== 35) {
    throw new Error(`Munger network ${nodes.length}/${edges.length}, expected 27/35`);
  }
  return { nodes, edges, meta: data.meta || {} };
}

function buildTalksData() {
  const indexRaw = read("charles-munger/parts/talks/INDEX.md");
  const table = indexRaw.split(/\n## /)[0];
  const rows = table.split("\n").filter((line) => line.startsWith("|"));
  const talks = [];
  for (const row of rows.slice(2)) {
    const cells = row.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 4) continue;
    const dateRaw = cells[0];
    if (!/^\d{4}(-\d{2}-\d{2})?(\s*[（(]|$)/.test(dateRaw)) continue;
    const venue = cells[1].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*/g, "").trim();
    const type = cells[2].trim();
    const videoCell = cells[3];
    const url = cleanUrl(videoCell);
    const date = dateRaw.replace(/\s+/g, "");
    const official = date.startsWith("2023-02-15") && url.includes("9VVPO3KWj3A");
    if (url.includes("9VVPO3KWj3A") && !official) throw new Error("2023 embed was not tied to the dated CNBC row");
    if (url.includes("GcWYv6vy80Y") && official) throw new Error("Refusing to treat the 2015 upload as official");
    talks.push({
      id: date.slice(0, 10) || `talk-${talks.length}`,
      date: dateRaw.trim(),
      venue: escapeHtml(venue),
      videoUrl: url,
      embedUrl: official ? "https://www.youtube.com/embed/9VVPO3KWj3A" : "",
      type,
      typeEn: type === "日报年会" ? "Daily Journal meeting" : "Other meeting",
    });
  }
  if (talks.length !== 3) throw new Error(`Expected 3 Munger talks, got ${talks.length}`);
  const embedded = talks.filter((talk) => talk.embedUrl);
  if (embedded.length !== 1) throw new Error(`Expected 1 official Munger embed, got ${embedded.length}`);
  return {
    count: talks.length,
    talks: talks.sort((a, b) => b.date.localeCompare(a.date)),
    meetings: talks.filter((talk) => talk.type === "日报年会").length,
    interviews: talks.filter((talk) => talk.type !== "日报年会").length,
  };
}

function careerPct(year, month = 1, day = 1) {
  const start = 1924;
  const end = 2023 + 10 / 12 + 27 / 365;
  const at = year + (month - 1) / 12 + (day - 1) / 365;
  return Math.max(0, Math.min(100, ((at - start) / (end - start)) * 100));
}

export function buildMungerData() {
  const timeline = buildTimelineData();
  const investments = buildInvestmentsData();
  const letters = buildLettersData();
  const people = buildPeopleData();
  const network = buildNetworkData();
  const talks = buildTalksData();
  if (timeline.count !== 27) throw new Error(`Munger timeline ${timeline.count}, expected 27`);
  if (investments.count !== 8) throw new Error(`Munger investments ${investments.count}, expected 8`);
  if (people.count !== 7) throw new Error(`Munger people ${people.count}, expected 7`);

  const dots = [
    ["1924", 1924, 1, 1, "#FF6A13"],
    ["1948", 1948, 1, 1, "#FF2D78"],
    ["1959", 1959, 1, 1, "#7B4DFF"],
    ["1962", 1962, 1, 1, "#7B4DFF"],
    ["1972", 1972, 1, 3, "#1E7BFF"],
    ["1978", 1978, 1, 1, "#1E7BFF"],
    ["1984", 1984, 1, 1, "#00B8A9"],
    ["2011", 2011, 6, 24, "#00B8A9"],
    ["2023-11-28", 2023, 11, 28, "#FFB400"],
  ].map(([label, year, month, day, color]) => ({
    label,
    pct: careerPct(year, month, day).toFixed(2),
    color,
    title: label,
  }));

  return {
    meta: {
      generatedAt: new Date().toISOString(),
      repository: "yangwenmai/people-atlas",
      person: "charles-munger",
    },
    stats: {
      timeline: timeline.count,
      investments: investments.count,
      letters: letters.count,
      wesco: letters.wesco,
      essays: letters.essays,
      people: people.count,
      nodes: network.nodes.length,
      edges: network.edges.length,
      talks: talks.count,
      lunches: 0,
    },
    page: {
      title: "查理·芒格 · Charles T. Munger · People Atlas",
      nameZh: "查理·芒格",
      nameEn: "Charles T. Munger",
      kickerZh: "查理·芒格、日报与 Wesco",
      kickerEn: "Charles Munger, the Daily Journal, and Wesco",
      portrait: "assets/portraits/charlie-munger-2010.jpg",
      portraitAlt: "查理·芒格，2010 年",
      portraitSource: "https://commons.wikimedia.org/wiki/File:Charlie_Munger_2.jpg",
      portraitCredit: "Nick Webb, 2010-05-05, CC BY 2.0, Wikimedia Commons File:Charlie Munger 2.jpg",
      ledeZh:
        "查理·芒格 1924 年在奥马哈出生，2023 年 11 月 28 日去世。律师事务所的纪念文写生日是 1 月 1 日；巴菲特在 2023 年信里说，他去世时距 100 岁生日还有 33 天。若生日是 1924-01-01，到 2024-01-01 相隔 34 天。两处都保留。官方讣告写他在加州一家医院去世，另有报道写帕萨迪纳或圣巴巴拉。1978 年起他任伯克希尔董事兼副主席。本页的信是他署名的 Wesco 信和三篇文章，不是伯克希尔年度股东信。",
      ledeEn:
        "Charles Munger was born in Omaha in 1924 and died on 28 November 2023. A law-firm memorial gives 1 January as the birthday. Buffett’s 2023 letter says he died 33 days before his 100th birthday. If the birthday were 1 January 1924, the gap to 1 January 2024 is 34 days. Both wordings stay. The official obituary says a California hospital; other reports say Pasadena or Santa Barbara. He was a Berkshire director and vice chairman from 1978. The letters here are his Wesco letters and three essays, not Berkshire’s annual shareholder letters.",
      milestones: [
        { date: "1924-01-01", zh: "纪念文所记出生日", en: "Birth date in the memorial" },
        { date: "1959", zh: "与巴菲特初次见面", en: "Met Buffett" },
        { date: "1962", zh: "开始做资金管理", en: "Began managing money" },
        { date: "1972-01-03", zh: "蓝筹买入喜诗", en: "Blue Chip bought See’s" },
        { date: "1978", zh: "任伯克希尔副主席", en: "Berkshire vice chairman" },
        { date: "1984–2011", zh: "Wesco 董事长", en: "Wesco chairman" },
        { date: "2023-11-28", zh: "在加州一家医院去世", en: "Died at a California hospital" },
      ],
      careerLabels: ["1924", "1948", "1959", "1978", "1984", "2011", "2023"],
      careerDots: dots,
      showEventAges: false,
      eras: ERAS,
      includeLunches: false,
      nav: [
        { id: "timeline", zh: "人生履历", en: "Timeline" },
        { id: "investments", zh: "逐笔投资", en: "Investments" },
        { id: "letters", zh: "本人文稿", en: "Writings" },
        { id: "people", zh: "人物", en: "People" },
        { id: "network", zh: "关系网", en: "Network" },
        { id: "talks", zh: "访谈与大会", en: "Talks" },
      ],
      headings: {
        timeline: { zh: "人生履历时间线", en: "Life timeline" },
        investments: { zh: "逐笔投资档案", en: "Investments" },
        letters: { zh: "本人文稿", en: "His writings" },
        people: { zh: "人物关系", en: "People" },
        network: { zh: "机构关系网", en: "Network" },
        talks: { zh: "访谈与大会视频", en: "Talks and meetings" },
      },
      notes: {
        timeline: {
          zh: "共 27 条。日期写到档案能支持的精度。生日有两处说法，见 1924 年那一条，时间轴上不标一个确定年龄。",
          en: "27 entries. Dates stay as precise as the archive supports. The 1924 entry keeps both birthday wordings, so the axis does not print one settled age.",
        },
        investments: {
          zh: "共 8 份。条只画来源写明的年份。虚线或圆点表示起止没有写全。",
          en: "8 files. Bars use only years the sources state. Dashed marks are holds the sources do not fully date.",
        },
        letters: {
          zh: "共 16 篇：Wesco 致股东信 13 封（官网索引现为 1997–2009），文章 3 篇。伯克希尔年度股东信不是他的信，不收在这里。2001 与 2006 的 PDF 没有稳定打开，这两年不摘句子。1997 年以前的信不在那份索引上，这里没有。",
          en: "16 pieces: 13 Wesco letters (the official index currently lists 1997–2009) and 3 essays. Berkshire’s annual shareholder letters are not his, and they are not here. The 2001 and 2006 PDFs did not open reliably, so those years are not quoted. Earlier Wesco letters are not on that index.",
        },
        people: { zh: "共 7 位", en: "7 people" },
        network: {
          zh: "节点 27，关系 35。名字在悬停和右侧，默认不铺在每个圆上。",
          en: "27 nodes, 35 ties. Names show on hover and in the side panel.",
        },
        talks: {
          zh: "共 3 场。只有核过的官方频道视频才在页内播放。有链接但不是官方频道的，只打开原页面。没有链接的，不放按钮。",
          en: "3 events. Only a checked official-channel video plays on the page. Any other link opens the original page. No link, no button.",
        },
      },
      statsCards: [
        { n: "27", unitZh: "条", unitEn: "", labelZh: "人生履历", labelEn: "Timeline" },
        { n: "8", unitZh: "份", unitEn: "", labelZh: "逐笔投资", labelEn: "Investments" },
        { n: "16", unitZh: "篇", unitEn: "", labelZh: "文稿 · Wesco 13 + 文章 3", labelEn: "Writings · 13 Wesco + 3 essays" },
        { n: "7", unitZh: "位", unitEn: "", labelZh: "人物档案", labelEn: "People" },
        { n: "27", unitZh: "个", unitEn: "", labelZh: "节点 · 35 边", labelEn: "Nodes · 35 ties" },
        { n: "3", unitZh: "场", unitEn: "", labelZh: "日报年会 2 · 其他 1", labelEn: "2 DJCO meetings · 1 other" },
      ],
      peopleGroups: PEOPLE_GROUPS,
      axis: {
        start: 1960,
        end: 2026,
        ticks: [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026],
        majors: [1960, 1980, 2000, 2026],
      },
      network: {
        hubId: "charlie-munger",
        hubShort: "芒格",
        hubColor: "#FFB400",
        collapseType: null,
        portraits: {
          "charlie-munger": {
            src: "assets/portraits/charlie-munger-2010.jpg",
            source: "https://commons.wikimedia.org/wiki/File:Charlie_Munger_2.jpg",
            credit: "Nick Webb, 2010-05-05, CC BY 2.0",
          },
        },
      },
      talkFilters: [
        { type: "日报年会", zh: "日报年会", en: "Daily Journal", count: talks.meetings },
        { type: "其他大会", zh: "其他大会", en: "Other", count: talks.interviews },
      ],
    },
    timeline,
    investments,
    letters,
    people,
    network,
    talks,
    lunches: null,
  };
}
