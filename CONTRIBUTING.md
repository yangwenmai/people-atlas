# 如何参与

本仓库是多人物知识图集。一个人一个目录：沃伦·巴菲特在 `warren-buffett/`，查理·芒格在 `charles-munger/`，史蒂夫·乔布斯在 `steve-jobs/`，埃隆·马斯克在 `elon-musk/`。每个目录里的 Markdown 是该人的档案。仓库根的 GitHub Pages 站点只渲染这些文件。

改数据，改对应人物目录里的文件。发现页面把已有文件显示错了，再改 `site/`。不要改生成的 `site/dist/`（它不进版本库）。不要把已经生成的 HTML，或另行存在的 Grok Bot Page，当成数据源头。

正文用中文。引文保留原文（多为英文），必要时另起一行写中译，并标明「译文」。不要把译文写成原话。不要编造日期、引文、收益或持仓。没有可靠来源的数字宁可不写。

## 开始之前

1. 先读根目录 `README.md`，再读你要改的那个人的 `README.md` 和 `parts/*/README.md`。
2. 新增公司或人物时，先复制该人目录里对应的 `_template.md`，不要从空白文件自拟结构。
3. 能开 issue 先开 issue，写明是哪一个人、哪一类条目、主要来源是什么。
4. 用 PR 提交。合并到 `main` 之后，GitHub Actions 会重新构建 Pages。不必为了改正事实去改生成的页面。

路径：仓库根下写全 `warren-buffett/parts/...`、`charles-munger/parts/...`、`steve-jobs/parts/...` 或 `elon-musk/parts/...`。各人目录内部的旧写法 `parts/...` 表示该人自己的 `parts/`，不是仓库根。

## 共同的来源规则

- 优先一手来源：本人署名文字、监管披露、股东大会记录、官方新闻稿、相关机构的正式公告。
- 二手来源（传记、新闻、研究）可以使用，但要标明是二手。关键数字、日期和持仓不要只靠二手来源落笔。
- 每条事实写出来源名称、日期或年份，以及链接或文献。能定位到页码、脚注或段落的，尽量写上。
- 来源冲突时，把各方说法和各自来源并列写下，并注明存在分歧。不要自行选一个写成定论。
- 不得把模型生成的细节、记忆中的名言或未核对的收益率当作事实写入。

## 沃伦·巴菲特

档案在 `warren-buffett/parts/`。七个部分：履历、投资、股东信、人物、关系网、访谈与大会、慈善午餐。

### 时间线

写入 `warren-buffett/parts/timeline/timeline.md`。按时间顺序插入，不要另建文件。

```markdown
### YYYY 或 YYYY-MM 或 YYYY-MM-DD

- 事件：一句话标题
- 说明：中文简述，只写能被来源支撑的内容
- 来源：文献或链接，尽量精确到年份或页码
```

日期只写来源能支持的精度。只有年份就写年份。同一天有多件事，用多个块。若要让英文界面切换这条的标题和说明，可以额外写 `- Event:` 与 `- Note:`，英文里不要夹汉字。没有这两行时，英文界面仍显示中文正文，并标明这一条没有英文。不要为了填上英文而改写事实。

### 投资、股东信、人物、关系网、访谈

- 公司：复制 `warren-buffett/parts/investments/_template.md` 为 `companies/<slug>.md`。四个小节都保留：`为什么投`、`投了什么`、`投后收益`、`持有时长`。某一节没有可靠材料，写「暂无可靠来源」。收益必须先写口径。
- 股东信：在 `warren-buffett/parts/letters/years/` 下新增 `YYYY.md`。整理不等于全文转载。全文以伯克希尔官方发布为准。
- 人物：复制 `warren-buffett/parts/people/_template.md` 为 `profiles/<slug>.md`。写清与巴菲特或伯克希尔的关系。若同时出现在关系网里，一并改 `warren-buffett/parts/network/network.md` 与 `network.json`。
- 关系网：节点和边分表维护。`从` / `到` 必须指向已有节点的 `id`。
- 访谈与大会：复制 `warren-buffett/parts/talks/_template.md` 为 `events/YYYY-slug.md`。链官方或一手视频，不把成片放进仓库。

`<slug>` 用官方英文名的小写连字符形式。

### 慈善午餐

只放在巴菲特目录。先读 `warren-buffett/parts/lunches/README.md` 与 `SOURCES.md`。复制 `_template.md` 为 `auctions/YYYY.md`（若不是 2000–2022 年巴菲特主持的 Power of One 场次，用更明确的 slug）。常见汇总博客不足以单独落下一笔价格或一个名字。来源冲突时并列。不要把午餐得主默认写入关系网。不要给芒格补一栏同名的「慈善午餐」。

## 查理·芒格

档案在 `charles-munger/parts/`。六个部分：履历、投资、本人文稿、人物、关系网、访谈与大会。没有慈善午餐。

详细步骤、英文字段要求和文稿范围见 [charles-munger/CONTRIBUTING.md](charles-munger/CONTRIBUTING.md)。这里只记容易和巴菲特条目混在一起的几条：

- 时间线同时写中文和英文：`事件` / `Event`，`说明` / `Note`。英文字段不要出现汉字，标点用 ASCII。
- `charles-munger/parts/letters/` 只收芒格署名的文字：`wesco/` 下的 Wesco 致股东信，`essays/` 下有公开出处的文章或书面演讲。伯克希尔年度股东信是巴菲特或继任者的信，不放进这一部分。2014 年《Vice Chairman's Thoughts – Past and Future》是例外，那是芒格本人署名的专信。
- 投资只收与芒格本人、他主持或任职的载体、或有来源表明他推动的交易有关的档案。不要把伯克希尔 13F 整表复制进来。金额写来源里的单位，不要默认套用「亿美元」。
- 巴菲特的股东信可以用来核对两人共同经历里巴菲特写下的事实，但要标明那是巴菲特的叙述。

## 史蒂夫·乔布斯

档案在 `steve-jobs/parts/`。六个部分：履历、公司与持股、本人文字、人物、关系网、访谈与大会。没有慈善午餐。

详细步骤见 [steve-jobs/CONTRIBUTING.md](steve-jobs/CONTRIBUTING.md)。容易和别人的条目混在一起的几条：

- 出生只核到 1955 年。不要补月日或出生城市。
- `steve-jobs/parts/letters/` 只收他署名的演讲稿和信。苹果股东信不放在这里。只在互联网档案馆上找到的官方页，标成存档页。
- 持股区间写在 `spans.json` 的对象里，不要用小数年数组。

## 埃隆·马斯克

档案在 `elon-musk/parts/`。六个部分：履历、公司与持股、本人文字、人物、关系网、访谈与大会。没有慈善午餐。

详细步骤见 [elon-musk/CONTRIBUTING.md](elon-musk/CONTRIBUTING.md)。容易混的几条：

- 出生年份是 1971。证言里的出生日被遮盖，不要补一个日。
- 页面上的文稿只计他本人署名的两篇宏图。署名为 The Tesla Team 的 Part 3 和 Part IV 留在目录里，不计入文稿数。
- 仍在任的公司，条的右端是现在，不是那一年的一笔交易。

## 语言

- 条目正文、小节标题、表头用中文。
- 专有名词可保留官方英文，必要时在首次出现时加中文通行译名。
- 引文用原文。译文与原文分开。
- 文件名、YAML 字段名、关系网 `id` 用英文小写连字符。

## 提交

提交说明写清人物和条目类型。PR 按 `.github/PULL_REQUEST_TEMPLATE.md` 核对。一次 PR 尽量围绕同一个人的同一主题。
