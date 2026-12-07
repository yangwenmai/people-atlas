/**
 * Shared readers for a person page. Each person file supplies paths,
 * groups, talk types, and the whitelist. Facts stay in the markdown.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontMatter, parseTimeline, renderInline } from "./markdown.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function read(rel) {
  return fs.readFileSync(path.join(repoRoot, rel), "utf8");
}

export function exists(rel) {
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

export function loadTimeline(rel) {
  const parsed = parseTimeline(parseFrontMatter(read(rel)).body.replace(/^#[ \t]+[^\n]*\n+/, ""));
  const events = parsed.events.map((event, index) => {
    const titleEn = event.fields.enTitle || "";
    const noteEn = event.fields.enNote || "";
    if (!event.fields.zhTitle) throw new Error(`${rel} event ${event.date} is missing 事件`);
    if (!titleEn) throw new Error(`${rel} event ${event.date} is missing Event`);
    if (!event.fields.zhNote) throw new Error(`${rel} event ${event.date} is missing 说明`);
    if (!noteEn) throw new Error(`${rel} event ${event.date} is missing Note`);
    if (!event.fields.source) throw new Error(`${rel} event ${event.date} is missing 来源`);
    if (/[\u4e00-\u9fff]/.test(titleEn) || /[\u4e00-\u9fff]/.test(noteEn)) {
      throw new Error(`${rel} event ${event.date} has Han characters in Event or Note`);
    }
    return {
      id: index + 1,
      date: event.date,
      year: event.year,
      title: renderInline(event.fields.zhTitle),
      titleEn: renderInline(titleEn),
      note: renderInline(event.fields.zhNote),
      noteEn: renderInline(noteEn),
      source: renderInline(event.fields.source),
      extra: (event.fields.extra || []).map((line) => renderInline(line)),
    };
  });
  if (!events.length) throw new Error(`${rel} parsed 0 timeline events`);
  return { count: events.length, events };
}

export function loadInvestments(personId) {
  const spansPath = `${personId}/parts/investments/spans.json`;
  const spansData = JSON.parse(read(spansPath));
  const files = listMd(`${personId}/parts/investments/companies`);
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
    const parsed = parseFrontMatter(read(file));
    if (!hold || !Array.isArray(hold.segments) || hold.segments.length === 0) {
      throw new Error(`${slug} is missing segments`);
    }
    if (parsed.data.status !== hold.status) {
      throw new Error(`Status drift for ${slug}: file=${parsed.data.status} chart=${hold.status}`);
    }
    for (const seg of hold.segments) {
      if (Array.isArray(seg)) throw new Error(`${slug} still uses the array span form`);
      if (typeof seg.start !== "number") throw new Error(`${slug} is missing a numeric start`);
      if (!(seg.end == null || typeof seg.end === "number")) throw new Error(`${slug} has a bad end`);
      if (![0, 1, 2].includes(seg.flag)) throw new Error(`${slug} has an unknown flag`);
      if (!seg.range || !seg.note) throw new Error(`${slug} span is missing range or note`);
    }
    const firstStart = Math.min(...hold.segments.map((seg) => seg.start));
    const status = hold.status;
    return {
      id: slug,
      name: parsed.data.name_zh || hold.name || slug,
      nameEn: parsed.data.name_en || slug,
      status,
      statusEn: status === "持有中" ? "Held" : status === "已退出" ? "Exited" : "Unclear",
      segments: hold.segments,
      firstStart,
    };
  });
  return {
    count: investments.length,
    investments: investments.sort((a, b) => a.firstStart - b.firstStart || a.name.localeCompare(b.name, "zh")),
  };
}

function extractQuotes(body) {
  const quotes = [];
  let current = null;
  for (const line of body.split("\n")) {
    if (line.startsWith(">")) {
      if (!current) current = { en: "", zh: "" };
      const bit = line.replace(/^>\s?/, "").trim();
      if (bit) current.en += `${bit} `;
    } else if (line.startsWith("译文：") || line.startsWith("译文:")) {
      if (current) {
        current.zh = line.replace(/^译文[:：]/, "").trim();
        current.en = current.en.trim();
        quotes.push(current);
        current = null;
      }
    }
  }
  return quotes.slice(0, 3);
}

export function loadLetters(personId, specs) {
  const letters = specs.map((spec) => {
    const raw = read(`${personId}/${spec.file}`);
    const signed = raw.match(/^署期：[ \t]*(\d{4}(?:-\d{2}){0,2})[ \t]*$/m);
    if (!signed) throw new Error(`${spec.file} is missing a 署期 line`);
    if (!raw.includes(spec.url)) throw new Error(`${spec.file} does not contain ${spec.url}`);
    let host = "";
    try {
      host = new URL(spec.url).host;
    } catch {
      throw new Error(`${spec.file} has a dirty url ${spec.url}`);
    }
    if (!spec.hosts.includes(host)) throw new Error(`${spec.file} host ${host} is not on the whitelist`);
    if (/[\s<>]/.test(spec.url) || spec.url.includes("](")) {
      throw new Error(`${spec.file} url is not a single clean URL`);
    }
    const quotes = extractQuotes(raw);
    return {
      key: spec.key,
      sort: spec.sort,
      label: spec.label,
      year: Number(String(spec.sort).slice(0, 4)),
      headingZh: spec.headingZh,
      headingEn: spec.headingEn,
      pdfUrl: spec.url,
      linkLabelZh: spec.linkLabelZh,
      linkLabelEn: spec.linkLabelEn,
      signed: signed[1],
      quotes,
      emptyZh: quotes.length ? "" : spec.emptyZh,
      emptyEn: quotes.length ? "" : spec.emptyEn,
    };
  });
  const keys = new Set();
  for (const letter of letters) {
    if (keys.has(letter.key)) throw new Error(`Duplicate letter key ${letter.key}`);
    keys.add(letter.key);
  }
  return { count: letters.length, letters };
}

export function loadPeople(personId, groupMap) {
  const portraitPath = `${personId}/assets/portraits/people/PORTRAITS.json`;
  const portraits = exists(portraitPath) ? JSON.parse(read(portraitPath)) : {};
  for (const [slug, info] of Object.entries(portraits)) {
    if (!info || !info.file || !info.source || !info.license || !info.credit) {
      throw new Error(`Portrait ${slug} is missing file, source, license, or credit`);
    }
    const rel = `${personId}/assets/portraits/people/${info.file}`;
    if (!exists(rel)) throw new Error(`Portrait file missing: ${rel}`);
  }
  const files = listMd(`${personId}/parts/people/profiles`);
  const people = files.map((file) => {
    const parsed = parseFrontMatter(read(file));
    const slug = path.posix.basename(file, ".md");
    const meta = groupMap[slug];
    if (!meta || meta.group == null || !meta.en) throw new Error(`Missing group or English relation for ${slug}`);
    const portrait = portraits[slug] || null;
    return {
      id: slug,
      name: parsed.data.name_zh || slug,
      nameEn: parsed.data.name_en || slug,
      group: meta.group,
      relation: parsed.data.role || "",
      relationEn: meta.en,
      networkId: parsed.data.network_id || slug,
      portrait: portrait
        ? {
            src: `assets/portraits/people/${portrait.file}`,
            source: portrait.source,
            license: portrait.license,
            credit: portrait.credit,
          }
        : null,
    };
  });
  return {
    count: people.length,
    people: people.sort((a, b) => a.group - b.group || a.name.localeCompare(b.name, "zh")),
  };
}

export function loadNetwork(personId, people) {
  const data = JSON.parse(read(`${personId}/parts/network/network.json`));
  const nodes = data.nodes || [];
  const edges = data.edges || [];
  const ids = new Set(nodes.map((node) => node.id));
  if (data.meta?.node_count !== nodes.length || data.meta?.edge_count !== edges.length) {
    throw new Error(
      `${personId} network meta ${data.meta?.node_count}/${data.meta?.edge_count} != ${nodes.length}/${edges.length}`,
    );
  }
  for (const node of nodes) {
    if (!node.sources) throw new Error(`Network node ${node.id} is missing sources`);
    if (!node.type || !node.name) throw new Error(`Network node ${node.id} is missing type or name`);
  }
  for (const edge of edges) {
    if (!edge.sources) throw new Error(`Network edge ${edge.from}->${edge.to} is missing sources`);
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new Error(`Network edge ${edge.from}->${edge.to} points at a missing node`);
    }
  }
  for (const person of people) {
    const slug = person.networkId || person.id;
    if (!ids.has(slug)) throw new Error(`Profile ${person.id} is not a network node`);
  }
  return { nodes, edges, meta: data.meta || {} };
}

function stripMd(text) {
  return String(text || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function youtubeIds(text) {
  return [...String(text).matchAll(/youtube\.com\/watch\?v=([\w-]{6,})/g)].map((match) => match[1]);
}

function firstUrl(text) {
  const match = String(text).match(/https?:\/\/[^\s)\]>]+/);
  return match ? match[0].replace(/[.,;:]+$/, "") : "";
}

export function loadTalks({ indexRel, eventsDir, sectionHeading, typeMap, whitelist }) {
  const indexRaw = read(indexRel);
  let body = indexRaw;
  if (sectionHeading) {
    const start = indexRaw.search(new RegExp(`^##\\s*${sectionHeading}\\s*$`, "m"));
    if (start < 0) throw new Error(`${indexRel} is missing section ${sectionHeading}`);
    const rest = indexRaw.slice(start);
    const next = rest.search(/\n##\s+/);
    body = next < 0 ? rest : rest.slice(0, next);
  }
  const lines = body.split("\n").filter((line) => line.trim().startsWith("|"));
  if (lines.length < 3) throw new Error(`${indexRel} talk table is missing`);
  const rows = lines.slice(2);
  const eventFiles = new Set(listMd(eventsDir).map((file) => path.posix.basename(file, ".md")));
  const talks = [];
  const seen = new Set();
  for (const row of rows) {
    const cells = row
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (cells.length < 4) throw new Error(`${indexRel} has a short talk row: ${row}`);
    const dateMatch = cells[0].match(/^(\d{4}(?:-\d{2}(?:-\d{2})?)?)/);
    if (!dateMatch) throw new Error(`${indexRel} could not read a date from: ${cells[0]}`);
    const date = dateMatch[1];
    const fileMatch = (cells[4] || "").match(/events\/([\w-]+)\.md/) || (cells[3] || "").match(/events\/([\w-]+)\.md/);
    if (!fileMatch) throw new Error(`${indexRel} row ${date} is missing an event file link`);
    const id = fileMatch[1];
    if (seen.has(id)) throw new Error(`${indexRel} reuses talk id ${id}`);
    seen.add(id);
    if (!eventFiles.has(id)) throw new Error(`${indexRel} points at a missing event file ${id}`);
    const mapped = typeMap[cells[2]];
    if (!mapped) throw new Error(`${indexRel} has an unmapped talk type: ${cells[2]}`);
    const ids = youtubeIds(cells[3]);
    const matched = whitelist.filter((item) => ids.includes(item.id) && item.date === date && item.slug === id);
    if (matched.length > 1) throw new Error(`${id} matches more than one whitelist video`);
    for (const videoId of ids) {
      const known = whitelist.find((item) => item.id === videoId);
      if (known && (known.date !== date || known.slug !== id)) {
        throw new Error(`Whitelist video ${videoId} does not match ${id} on ${date}`);
      }
    }
    const videoUrl = ids.length ? `https://www.youtube.com/watch?v=${matched[0] ? matched[0].id : ids[0]}` : firstUrl(cells[3]);
    const embed = matched[0] ? `https://www.youtube.com/embed/${matched[0].id}` : "";
    talks.push({
      id,
      date,
      venue: stripMd(cells[1]),
      videoUrl,
      embedUrl: embed,
      type: mapped.type,
      typeEn: mapped.en,
    });
  }
  if (!talks.length) throw new Error(`${indexRel} parsed 0 talk rows`);
  const unused = whitelist.filter((item) => !talks.some((talk) => talk.embedUrl.endsWith(`/${item.id}`)));
  if (unused.length) throw new Error(`Whitelist videos not embedded: ${unused.map((item) => item.id).join(", ")}`);
  return {
    count: talks.length,
    talks: talks.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
  };
}
