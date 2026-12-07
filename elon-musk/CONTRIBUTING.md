# 如何参与：埃隆·马斯克

本文件只约束 `elon-musk/` 里的条目。仓库级流程（PR、issue、Pages）以根目录 [CONTRIBUTING.md](../CONTRIBUTING.md) 为准。

这不是一个单独的仓库。不要把条目提交到别的远程。

正文用中文。引文保留原文，译文标明「译文」。英文字段不要出现汉字，标点用 ASCII。不要编造日期、引文、收益、持股或视频。

出生年份是 1971。证言里的出生日被遮盖。不要补一个日，也不要为了算年龄挑一个日。

## 新增一条时间线事件

写入 `elon-musk/parts/timeline/timeline.md`。按时间顺序插入，不要另建文件。每条都写 `事件` / `Event`、`说明` / `Note`、`来源`。`Event` 和 `Note` 不要夹汉字。

## 新增一家公司

1. 复制 `elon-musk/parts/investments/_template.md` 为 `companies/<slug>.md`。
2. 在 `spans.json` 里用对象写区间：`start`、`end`、`flag`、`range`、`note`。仍在任的右端用当前年末，`note` 写明那是现在，不是那一年的交易。
3. 成立日没有核到的公司不要单开一份投资档案。关系网里可以先有节点。

## 新增一则本人文字

只收他本人署名的文字，放在 `parts/letters/master-plans/`。署名为 The Tesla Team 的篇目可以留档，并在索引里标明不是他的信，不要计入页面上的文稿数。

每篇在 `## 出处` 下单独一行写 `署期：YYYY-MM-DD`。

## 人物、关系网、访谈

- 人物的关系说明同时给出英文，英文只复述已有来源里的角色。
- 关系网的节点和边都要有 `sources`。
- 访谈主表在 `parts/talks/INDEX.md`。日期可以是年或年月。同一年有多场时，用事件文件名做页面上的 id，不要只用年份。页内播放只留给白名单里已经核对过官方频道的视频，写在 `site/elon-musk-data.mjs`。
