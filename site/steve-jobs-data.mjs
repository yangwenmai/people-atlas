/**
 * Steve Jobs page data. Counts and wording come from steve-jobs/.
 */
import { loadInvestments, loadLetters, loadNetwork, loadPeople, loadTalks, loadTimeline, read, exists } from "./person-kit.mjs";

const ID = "steve-jobs";

const GROUPS = [
  { id: 0, name: "共同创办", en: "Co-founder" },
  { id: 1, name: "家人", en: "Family" },
  { id: 2, name: "苹果", en: "Apple" },
  { id: 3, name: "皮克斯与迪士尼", en: "Pixar and Disney" },
];

const PEOPLE = {
  "steve-wozniak": { group: 0, en: "Co-founded Apple" },
  "laurene-powell-jobs": { group: 1, en: "His wife" },
  "tim-cook": { group: 2, en: "Succeeded him as chief executive" },
  "gil-amelio": { group: 2, en: "Chairman and chief executive when Jobs returned to Apple" },
  "ed-catmull": { group: 3, en: "President of Pixar; president of the animation studios after the acquisition" },
  "john-lasseter": {
    group: 3,
    en: "Executive vice president at Pixar; chief creative officer of the animation studios after the acquisition",
  },
  "robert-iger": { group: 3, en: "Disney president and chief executive when the Pixar acquisition was announced and completed" },
};

const CREDIT =
  "史蒂夫·乔布斯在 2010 年全球开发者大会上展示 iPhone 4。Matthew Yohe 拍摄。CC BY-SA 3.0。来自 Wikimedia Commons（File:Steve Jobs Headshot 2010-CROP.jpg，截取自 File:Steve Jobs Headshot 2010.JPG）。";

function letter(spec) {
  return {
    hosts: spec.archive ? ["web.archive.org"] : spec.hosts,
    linkLabelZh: spec.archive ? "存档页" : "官方原文",
    linkLabelEn: spec.archive ? "Archived page" : "Official text",
    emptyZh: "这篇这一页没有摘出原句。",
    emptyEn: "This piece has no excerpt on this page.",
    ...spec,
  };
}

export function buildSteveJobsData() {
  const attribution = read(`${ID}/assets/portraits/ATTRIBUTION.md`);
  if (!attribution.includes("Matthew Yohe") || !attribution.includes("CC BY-SA 3.0") || !attribution.includes("2010-06-07")) {
    throw new Error("Jobs attribution is missing the photographer, license, or date");
  }
  if (!exists(`${ID}/assets/portraits/steve-jobs-2010.jpg`)) throw new Error("Jobs portrait file is missing");

  const timeline = loadTimeline(`${ID}/parts/timeline/timeline.md`);
  const investments = loadInvestments(ID);
  const letters = loadLetters(ID, [
    letter({
      file: "parts/letters/speeches/2005-stanford-commencement.md",
      key: "2005-06-12",
      sort: "2005-06-12",
      label: "2005-06-12",
      headingZh: "斯坦福大学毕业典礼演讲",
      headingEn: "Stanford commencement address",
      url: "https://news.stanford.edu/stories/2005/06/youve-got-find-love-jobs-says",
      hosts: ["news.stanford.edu"],
    }),
    letter({
      file: "parts/letters/open-letters/2007-thoughts-on-music.md",
      key: "2007-02-06",
      sort: "2007-02-06",
      label: "2007-02-06",
      headingZh: "Thoughts on Music",
      headingEn: "Thoughts on Music",
      url: "https://web.archive.org/web/20070207234839/http://www.apple.com/hotnews/thoughtsonmusic/",
      archive: true,
    }),
    letter({
      file: "parts/letters/open-letters/2009-01-05-letter-to-apple-community.md",
      key: "2009-01-05",
      sort: "2009-01-05",
      label: "2009-01-05",
      headingZh: "致苹果社区的信",
      headingEn: "Letter to the Apple community",
      url: "https://www.apple.com/newsroom/2009/01/05Letter-from-Apple-CEO-Steve-Jobs/",
      hosts: ["www.apple.com"],
    }),
    letter({
      file: "parts/letters/open-letters/2009-01-14-medical-leave.md",
      key: "2009-01-14",
      sort: "2009-01-14",
      label: "2009-01-14",
      headingZh: "致全体员工：医疗休假",
      headingEn: "Email to employees: medical leave",
      url: "https://www.apple.com/newsroom/2009/01/14Apple-Media-Advisory/",
      hosts: ["www.apple.com"],
    }),
    letter({
      file: "parts/letters/open-letters/2010-thoughts-on-flash.md",
      key: "2010-04",
      sort: "2010-04",
      label: "2010-04",
      headingZh: "Thoughts on Flash",
      headingEn: "Thoughts on Flash",
      url: "https://web.archive.org/web/20100502021750/http://www.apple.com/hotnews/thoughts-on-flash/",
      archive: true,
    }),
    letter({
      file: "parts/letters/open-letters/2011-01-17-medical-leave.md",
      key: "2011-01-17",
      sort: "2011-01-17",
      label: "2011-01-17",
      headingZh: "致全体员工：再次医疗休假",
      headingEn: "Email to employees: another medical leave",
      url: "https://www.apple.com/newsroom/2011/01/17Apple-Media-Advisory/",
      hosts: ["www.apple.com"],
    }),
    letter({
      file: "parts/letters/open-letters/2011-08-24-resignation.md",
      key: "2011-08-24",
      sort: "2011-08-24",
      label: "2011-08-24",
      headingZh: "辞去首席执行官的信",
      headingEn: "Letter resigning as chief executive",
      url: "https://www.apple.com/newsroom/2011/08/24Letter-from-Steve-Jobs/",
      hosts: ["www.apple.com"],
    }),
  ]);
  const people = loadPeople(ID, PEOPLE);
  const network = loadNetwork(ID, people.people);
  const talks = loadTalks({
    indexRel: `${ID}/parts/talks/INDEX.md`,
    eventsDir: `${ID}/parts/talks/events`,
    sectionHeading: "已纳入",
    typeMap: {
      毕业典礼或其他大会: { type: "演讲", en: "Address" },
      产品发布会或主题演讲: { type: "发布会", en: "Launch" },
    },
    whitelist: [
      {
        id: "UF8uR6Z6KLc",
        channel: "Stanford",
        date: "2005-06-12",
        slug: "2005-06-12-stanford-commencement",
      },
    ],
  });
  const talkFilters = [
    { type: "演讲", zh: "演讲", en: "Address" },
    { type: "发布会", zh: "发布会", en: "Launch" },
  ].map((item) => ({ ...item, count: talks.talks.filter((talk) => talk.type === item.type).length }));
  if (talkFilters.reduce((sum, item) => sum + item.count, 0) !== talks.count) {
    throw new Error("Jobs talk filter counts do not add up");
  }

  const span = 2011 - 1955;
  const dot = (year, color) => ({
    label: String(year),
    pct: (((year - 1955) / span) * 100).toFixed(2),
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
      title: "史蒂夫·乔布斯 · Steve Jobs · People Atlas",
      nameZh: "史蒂夫·乔布斯",
      nameEn: "Steve Jobs",
      kickerZh: "史蒂夫·乔布斯与苹果",
      kickerEn: "Steve Jobs and Apple",
      portrait: "assets/portraits/steve-jobs-2010.jpg",
      portraitAlt: "史蒂夫·乔布斯在 2010 年全球开发者大会上展示 iPhone 4",
      portraitSource: "https://commons.wikimedia.org/wiki/File:Steve_Jobs_Headshot_2010-CROP.jpg",
      portraitCredit: CREDIT,
      ledeZh:
        "公开记录把史蒂夫·乔布斯的出生年份写为 1955，把去世写为 2011 年 10 月 5 日。出生的月、日和地点没有一份可以写定的记录，所以这里不标年龄。1976 年 4 月 1 日苹果成立；1985 年他离开苹果；1996 年 12 月 20 日宣布回到苹果；2011 年 8 月 24 日辞去首席执行官。",
      ledeEn:
        "Public records give 1955 as Steve Jobs's birth year and 5 October 2011 as the day he died. No record here settles the month, day, or place of birth, so this page does not print an age. Apple was founded on 1 April 1976. He left in 1985, a return was announced on 20 December 1996, and he resigned as chief executive on 24 August 2011.",
      milestones: [
        { date: "1955", zh: "出生年份", en: "Birth year" },
        { date: "1976-04-01", zh: "苹果成立", en: "Apple founded" },
        { date: "1985", zh: "离开苹果", en: "Left Apple" },
        { date: "1996-12-20", zh: "宣布回到苹果", en: "Return announced" },
        { date: "2007-01-09", zh: "发布 iPhone", en: "iPhone launch" },
        { date: "2011-08-24", zh: "辞去首席执行官", en: "Resigned as CEO" },
        { date: "2011-10-05", zh: "去世", en: "Died" },
      ],
      careerLabels: ["1955", "1976", "1985", "1996", "2007", "2011"],
      careerDots: [dot(1955, "#FF6A13"), dot(1976, "#FF2D78"), dot(1985, "#7B4DFF"), dot(1996, "#1E7BFF"), dot(2007, "#00B8A9"), dot(2011, "#FFB400")],
      showEventAges: false,
      eras: [
        { name: "早年", en: "Early years", span: "1955–1975", from: 1955, to: 1976 },
        { name: "苹果初创", en: "First Apple years", span: "1976–1985", from: 1976, to: 1986 },
        { name: "NeXT 与皮克斯", en: "NeXT and Pixar", span: "1986–1996", from: 1986, to: 1997 },
        { name: "回到苹果", en: "Return to Apple", span: "1997–2011", from: 1997, to: 2012 },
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
          zh: `共 ${timeline.count} 条。出生只核到 1955 年，月日和地点没有写定，所以不标年龄。`,
          en: `${timeline.count} entries. The birth record here is the year 1955 only, so ages are not shown.`,
        },
        investments: {
          zh: `共 ${investments.count} 家。条只画来源写明的年份。虚线表示起止没有核全。`,
          en: `${investments.count} companies. Bars use only years the sources state. Dashed bars are not fully dated.`,
        },
        letters: {
          zh: `共 ${letters.count} 篇，都是他署名的讲话稿或信。2007 年的 Thoughts on Music 和 2010 年的 Thoughts on Flash 只剩互联网档案馆保存的官方页，链接写成存档页。苹果历年股东信不是他的信，不在这里。`,
          en: `${letters.count} pieces, all signed by him. Thoughts on Music (2007) and Thoughts on Flash (2010) survive as archived copies of the official pages, so those links are marked archived. Apple's annual shareholder letters are not his and are not here.`,
        },
        people: { zh: `共 ${people.count} 位`, en: `${people.count} people` },
        network: {
          zh: `节点 ${network.nodes.length}，关系 ${network.edges.length}。名字在悬停和右侧。`,
          en: `${network.nodes.length} nodes, ${network.edges.length} ties. Names show on hover and in the side panel.`,
        },
        talks: {
          zh: `共 ${talks.count} 场。只有核过的斯坦福大学官方频道视频才在页内播放。另外两场目前没有仍可打开的官方视频页，只留新闻稿链接。`,
          en: `${talks.count} events. Only the checked Stanford channel video plays on the page. The other two have no official video page that still opens, so they link to the news release.`,
        },
      },
      statsCards: [
        { n: String(timeline.count), unitZh: "条", unitEn: "", labelZh: "人生履历", labelEn: "Timeline" },
        { n: String(investments.count), unitZh: "家", unitEn: "", labelZh: "公司与持股", labelEn: "Companies" },
        { n: String(letters.count), unitZh: "篇", unitEn: "", labelZh: "本人文字", labelEn: "Writings" },
        { n: String(people.count), unitZh: "位", unitEn: "", labelZh: "人物", labelEn: "People" },
        { n: String(network.nodes.length), unitZh: "个", unitEn: "", labelZh: `节点 · ${network.edges.length} 边`, labelEn: `Nodes · ${network.edges.length} ties` },
        { n: String(talks.count), unitZh: "场", unitEn: "", labelZh: "演讲 1 · 发布会 2", labelEn: "1 address · 2 launches" },
      ],
      peopleGroups: GROUPS,
      axis: { start: 1970, end: 2012, ticks: [1970, 1980, 1990, 2000, 2010, 2012], majors: [1970, 1990, 2012] },
      network: {
        hubId: "steve-jobs",
        hubShort: "乔布斯",
        hubColor: "#FFB400",
        collapseType: null,
        portraits: {
          "steve-jobs": {
            src: "assets/portraits/steve-jobs-2010.jpg",
            source: "https://commons.wikimedia.org/wiki/File:Steve_Jobs_Headshot_2010-CROP.jpg",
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
