/**
 * Elon Musk page data. Counts and wording come from elon-musk/.
 * The two Tesla Team master plans stay in the archive and off this count.
 */
import { loadInvestments, loadLetters, loadNetwork, loadPeople, loadTalks, loadTimeline, read, exists } from "./person-kit.mjs";

const ID = "elon-musk";

const GROUPS = [
  { id: 0, name: "家人", en: "Family" },
  { id: 1, name: "特斯拉", en: "Tesla" },
  { id: 2, name: "PayPal", en: "PayPal" },
  { id: 3, name: "OpenAI", en: "OpenAI" },
];

const PEOPLE = {
  "kimbal-musk": { group: 0, en: "Brother; Zip2 co-founder; Tesla director" },
  "jb-straubel": { group: 1, en: "Tesla co-founder; former chief technology officer; current director" },
  "martin-eberhard": { group: 1, en: "Former Tesla executive and director" },
  "marc-tarpenning": { group: 1, en: "Former Tesla executive and director" },
  "robyn-denholm": { group: 1, en: "Tesla chair since November 2018; independent director" },
  "peter-thiel": { group: 2, en: "Confinity co-founder; PayPal chief executive and chairman while Musk was at PayPal" },
  "max-levchin": { group: 2, en: "Confinity and PayPal chief technology officer and director" },
  "sam-altman": { group: 3, en: "OpenAI co-chair named with Musk in the 2015 introduction" },
};

const CREDIT =
  "埃隆·马斯克，2018 年 7 月在伦敦皇家学会入院日。Duncan Hull 拍摄。CC BY-SA 4.0。来自 Wikimedia Commons；页面将来源列为 Debbie Rowe, Photographer，并将 The Royal Society 列为署名对象。";

export function buildElonMuskData() {
  const attribution = read(`${ID}/assets/portraits/ATTRIBUTION.md`);
  if (!attribution.includes("Duncan Hull") || !attribution.includes("CC BY-SA 4.0") || !attribution.includes("2018-07-13")) {
    throw new Error("Musk attribution is missing the photographer, license, or date");
  }
  if (!attribution.includes("The Royal Society") || !attribution.includes("Debbie Rowe")) {
    throw new Error("Musk attribution is missing the requested credit");
  }
  if (!exists(`${ID}/assets/portraits/elon-musk-2018.jpg`)) throw new Error("Musk portrait file is missing");

  const timeline = loadTimeline(`${ID}/parts/timeline/timeline.md`);
  const investments = loadInvestments(ID);
  const letters = loadLetters(ID, [
    {
      file: "parts/letters/master-plans/2006-secret-master-plan.md",
      key: "2006-08-02",
      sort: "2006-08-02",
      label: "2006-08-02",
      headingZh: "The Secret Tesla Motors Master Plan",
      headingEn: "The Secret Tesla Motors Master Plan",
      url: "https://www.tesla.com/secret-master-plan",
      hosts: ["www.tesla.com"],
      linkLabelZh: "官方原文",
      linkLabelEn: "Official text",
      emptyZh: "这篇这一页没有摘出原句。",
      emptyEn: "This piece has no excerpt on this page.",
    },
    {
      file: "parts/letters/master-plans/2016-master-plan-part-deux.md",
      key: "2016-07-20",
      sort: "2016-07-20",
      label: "2016-07-20",
      headingZh: "Master Plan, Part Deux",
      headingEn: "Master Plan, Part Deux",
      url: "https://www.tesla.com/master-plan-part-deux",
      hosts: ["www.tesla.com"],
      linkLabelZh: "官方原文",
      linkLabelEn: "Official text",
      emptyZh: "这篇这一页没有摘出原句。",
      emptyEn: "This piece has no excerpt on this page.",
    },
  ]);
  const people = loadPeople(ID, PEOPLE);
  const network = loadNetwork(ID, people.people);
  const talks = loadTalks({
    indexRel: `${ID}/parts/talks/INDEX.md`,
    eventsDir: `${ID}/parts/talks/events`,
    sectionHeading: "",
    typeMap: {
      访谈: { type: "访谈", en: "Interview" },
      公司活动: { type: "活动", en: "Event" },
      股东年会: { type: "年会", en: "Meeting" },
    },
    whitelist: [
      { id: "IgKWPdJWuBQ", channel: "TED", date: "2013-02", slug: "2013-02-ted-tesla-spacex-solarcity" },
      { id: "j0z4FweCy4M", channel: "Tesla", date: "2021", slug: "2021-tesla-ai-day" },
      { id: "ODSJsviD_SU", channel: "Tesla", date: "2022", slug: "2022-tesla-ai-day" },
      { id: "49e7LrxS3FQ", channel: "Tesla", date: "2022", slug: "2022-tesla-annual-shareholder-meeting" },
    ],
  });
  const talkFilters = [
    { type: "访谈", zh: "访谈", en: "Interview" },
    { type: "活动", zh: "活动", en: "Event" },
    { type: "年会", zh: "年会", en: "Meeting" },
  ].map((item) => ({ ...item, count: talks.talks.filter((talk) => talk.type === item.type).length }));
  if (talkFilters.reduce((sum, item) => sum + item.count, 0) !== talks.count) {
    throw new Error("Musk talk filter counts do not add up");
  }

  const span = 2026 - 1971;
  const dot = (year, color) => ({
    label: String(year),
    pct: (((year - 1971) / span) * 100).toFixed(2),
    color,
    title: String(year),
  });

  return {
    meta: { repository: "yangwenmai/people-atlas", person: ID },
    stats: {
      timeline: timeline.count,
      investments: investments.count,
      letters: letters.count,
      people: people.count,
      nodes: network.nodes.length,
      edges: network.edges.length,
      talks: talks.count,
      lunches: 0,
    },
    page: {
      title: "埃隆·马斯克 · Elon Musk · People Atlas",
      nameZh: "埃隆·马斯克",
      nameEn: "Elon Musk",
      kickerZh: "埃隆·马斯克与特斯拉",
      kickerEn: "Elon Musk and Tesla",
      portrait: "assets/portraits/elon-musk-2018.jpg",
      portraitAlt: "埃隆·马斯克，2018 年 7 月在伦敦皇家学会入院日",
      portraitSource: "https://commons.wikimedia.org/wiki/File:Elon_Musk_Royal_Society.jpg",
      portraitCredit: CREDIT,
      ledeZh:
        "公开记录把埃隆·马斯克的出生年份写为 1971，出生地是南非比勒陀利亚。证券交易委员会公开的证言遮盖了出生日，所以这里不标年龄，也不补一个月日。1995 年 11 月他与金巴尔共同创办 Zip2。特斯拉履历把他在 SpaceX 的职务写为自 2002 年 5 月起，把他出任特斯拉董事长写为 2004 年 4 月。",
      ledeEn:
        "Public records give 1971 as Elon Musk's birth year and Pretoria, South Africa, as the place. The birth date in the released SEC testimony is redacted, so this page does not print an age or fill in a day. He co-founded Zip2 with Kimbal in November 1995. Tesla's biography dates his SpaceX role from May 2002 and his Tesla chairmanship from April 2004.",
      milestones: [
        { date: "1971", zh: "出生年份", en: "Birth year" },
        { date: "1995-11", zh: "共同创办 Zip2", en: "Co-founded Zip2" },
        { date: "2002-05", zh: "SpaceX 职务起点", en: "SpaceX role begins" },
        { date: "2004-04", zh: "出任特斯拉董事长", en: "Became Tesla chair" },
        { date: "2010-06-28", zh: "特斯拉上市", en: "Tesla IPO" },
        { date: "2022-10-27", zh: "完成收购 Twitter", en: "Twitter acquisition closed" },
        { date: "2025-09-15", zh: "仍披露特斯拉持股", en: "Tesla stake still disclosed" },
      ],
      careerLabels: ["1971", "1995", "2002", "2010", "2022", "2025"],
      careerDots: [dot(1971, "#FF6A13"), dot(1995, "#FF2D78"), dot(2002, "#7B4DFF"), dot(2010, "#1E7BFF"), dot(2022, "#00B8A9"), dot(2025, "#FFB400")],
      showEventAges: false,
      eras: [
        { name: "早年与求学", en: "Early years", span: "1971–1994", from: 1971, to: 1995 },
        { name: "Zip2 与 PayPal", en: "Zip2 and PayPal", span: "1995–2002", from: 1995, to: 2003 },
        { name: "SpaceX 与特斯拉", en: "SpaceX and Tesla", span: "2003–2015", from: 2003, to: 2016 },
        { name: "多家公司并行", en: "Several companies", span: "2016–2026", from: 2016, to: 2027 },
      ],
      includeLunches: false,
      nav: [
        { id: "timeline", zh: "人生履历", en: "Timeline" },
        { id: "investments", zh: "公司与持股", en: "Companies" },
        { id: "letters", zh: "本人文字", en: "Writings" },
        { id: "people", zh: "人物", en: "People" },
        { id: "network", zh: "关系网", en: "Network" },
        { id: "talks", zh: "访谈与大会", en: "Talks" },
      ],
      headings: {
        timeline: { zh: "人生履历", en: "Timeline" },
        investments: { zh: "公司与持股", en: "Companies and holdings" },
        letters: { zh: "本人文字", en: "His writings" },
        people: { zh: "人物", en: "People" },
        network: { zh: "关系网", en: "Network" },
        talks: { zh: "访谈与大会", en: "Talks" },
      },
      notes: {
        timeline: {
          zh: `共 ${timeline.count} 条。出生只核到 1971 年。证言里的出生日被遮盖，所以不标年龄。`,
          en: `${timeline.count} entries. The birth record here is the year 1971. The day is redacted in the testimony, so ages are not shown.`,
        },
        investments: {
          zh: `共 ${investments.count} 家。条只画来源写明的年份。仍在任的，右端画到现在，不是那一年的一笔交易。虚线表示起止没有核全。`,
          en: `${investments.count} companies. Bars use only years the sources state. A role he still holds runs to the present, not to a transaction in that year. Dashed bars are not fully dated.`,
        },
        letters: {
          zh: `共 ${letters.count} 篇，都是他本人署名的特斯拉宏图。2023-04-05 的 Master Plan Part 3 和 2025-09-01 的 Master Plan Part IV 署名为 The Tesla Team，不收进这一栏。`,
          en: `${letters.count} pieces, both signed by him. Master Plan Part 3 (5 April 2023) and Master Plan Part IV (1 September 2025) are signed by The Tesla Team and are not counted here.`,
        },
        people: { zh: `共 ${people.count} 位`, en: `${people.count} people` },
        network: {
          zh: `节点 ${network.nodes.length}，关系 ${network.edges.length}。名字在悬停和右侧。`,
          en: `${network.nodes.length} nodes, ${network.edges.length} ties. Names show on hover and in the side panel.`,
        },
        talks: {
          zh: `共 ${talks.count} 场，都核到了官方频道，可以在页内播放。`,
          en: `${talks.count} events. Each one is on an official channel and can play on the page.`,
        },
      },
      statsCards: [
        { n: String(timeline.count), unitZh: "条", unitEn: "", labelZh: "人生履历", labelEn: "Timeline" },
        { n: String(investments.count), unitZh: "家", unitEn: "", labelZh: "公司与持股", labelEn: "Companies" },
        { n: String(letters.count), unitZh: "篇", unitEn: "", labelZh: "本人署名文稿", labelEn: "Signed writings" },
        { n: String(people.count), unitZh: "位", unitEn: "", labelZh: "人物", labelEn: "People" },
        { n: String(network.nodes.length), unitZh: "个", unitEn: "", labelZh: `节点 · ${network.edges.length} 边`, labelEn: `Nodes · ${network.edges.length} ties` },
        { n: String(talks.count), unitZh: "场", unitEn: "", labelZh: "访谈 1 · 活动 2 · 年会 1", labelEn: "1 interview · 2 events · 1 meeting" },
      ],
      peopleGroups: GROUPS,
      axis: { start: 1990, end: 2027, ticks: [1990, 2000, 2010, 2020, 2027], majors: [1990, 2010, 2027] },
      network: {
        hubId: "elon-musk",
        hubShort: "马斯克",
        hubColor: "#FFB400",
        collapseType: null,
        portraits: {
          "elon-musk": {
            src: "assets/portraits/elon-musk-2018.jpg",
            source: "https://commons.wikimedia.org/wiki/File:Elon_Musk_Royal_Society.jpg",
            credit: CREDIT,
          },
        },
      },
      talkFilters,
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
