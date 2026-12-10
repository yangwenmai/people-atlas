# 如何参与：史蒂夫·乔布斯

本文件只约束 `steve-jobs/` 里的条目。仓库级流程（PR、issue、Pages）以根目录 [CONTRIBUTING.md](../CONTRIBUTING.md) 为准。

这不是一个单独的仓库。不要把条目提交到别的远程。

正文用中文。引文保留原文，译文标明「译文」。英文字段（front matter 的 `*_en`、时间线的 `Event` / `Note`、关系的英文说明）不要出现汉字，标点用 ASCII。不要编造日期、引文、收益或持仓。

出生只核到 1955 年。不要补一个月日或出生城市，除非有一手书面记录，并在条目里并列出处。

## 新增一条时间线事件

写入 `steve-jobs/parts/timeline/timeline.md`。按时间顺序插入，不要另建文件。

```markdown
### YYYY 或 YYYY-MM 或 YYYY-MM-DD

- 事件：一句话标题
- Event: one-line title in English
- 说明：中文简述，只写能被来源支撑的内容
- Note: the same facts in English
- 来源：文献或链接
```

`Event` 和 `Note` 都要有。没有英文时不要把中文抄进这两个字段。

## 新增一家公司

1. 复制 `steve-jobs/parts/investments/_template.md` 为 `companies/<slug>.md`。
2. 在 `steve-jobs/parts/investments/spans.json` 里用对象写区间：`start`、`end`（仍在任则写当前年末或 `null`）、`flag`、`range`、`note`。不要用 `[start, end, flag]` 数组。
3. `status` 与条形图的 `status` 必须一致。

## 新增一则本人文字

只收他署名的讲话稿或信。苹果股东信不放在这里。

- 演讲：`parts/letters/speeches/`
- 公开信：`parts/letters/open-letters/`

每篇在 `## 出处` 下单独一行写 `署期：YYYY-MM-DD`（只有年月就写 `YYYY-MM`）。同一年有多篇时，用完整月日做文件名和页面上的标签。只在互联网档案馆上找到的官方页，链接标成存档页，不要写成仍在原址打开。

## 人物、关系网、访谈

- 人物：复制 `parts/people/_template.md`。关系说明同时给出英文，英文只翻译已有来源里的角色，不补新事实。
- 关系网：节点和边都要有 `sources`。`从` / `到` 必须指向已有节点。
- 访谈：只解析 `parts/talks/INDEX.md` 里「已纳入」表。日期可以是年、年月或年月日。页内播放只留给已经核对过官方频道的视频，并写进 `site/steve-jobs-data.mjs` 的白名单。没有视频页的场次只留新闻稿链接。
