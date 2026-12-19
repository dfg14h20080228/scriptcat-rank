# 脚本猫榜 · 灾备恢复手册

本站长期可用的完整备份。任何灾难场景下，按对应章节操作即可恢复。

## 备份里有什么

- `backup.tar.gz` — 完整备份包（站点源码 + 全部数据 + 管道脚本 + 文档，**不含任何账号密码**）
- `site-source.html` — 站点页面源码（即 script-search.html）
- `gen-data.mjs` — 数据生成脚本（抓 GreasyFork 镜像 + OpenUserJS + userscript.zone）
- `cf-worker.js` + `DEPLOY-CF.md` — 海外源 Cloudflare Worker 中转（可选）
- `package.json` — 依赖清单（仅 pinyin-pro）

## 场景 A：手机丢了 / 系统重置 / DSH 被卸载

1. 新手机上装 DSH（Ubuntu 环境 + node/npm 自带）
2. 下载本备份：`https://scriptcat-backup.surge.sh/restore/backup.tar.gz`
3. 解压到手机存储：`tar xzf backup.tar.gz -C ~/手机存储/DSH-Go`
4. 装依赖：`cd ~/手机存储/DSH-Go && npm i pinyin-pro --registry=https://registry.npmmirror.com`
5. 登录 surge（账号：**dfg14h@qq.com**，邮件验证码登录，密码不在公开备份里）：
   `npx surge`（按提示登录）
6. 部署主站：
   ```
   cd ~/手机存储/DSH-Go/surge-site
   SURGE_LOGIN=dfg14h@qq.com surge . --domain scriptcat-rank.surge.sh
   ```
   （若原账号已无法登录：注册新 surge 账号，换用新子域名，如 myname-rank.surge.sh，
   全站是纯静态站，换个域名不影响任何功能，把新链接分享出去即可）
7. 手动跑一次数据：`node gen-data.mjs`（输出到手机存储/DSH-Go/data/）
8. 在 DSH 里重建定时任务（参数见文末）

## 场景 B：surge 账号被封 / 服务停用

全站是**纯静态站**（HTML+JS+JSON），可部署到任何静态托管：
- Cloudflare Pages（推荐，国内访问也稳）
- GitHub Pages
- Vercel / Netlify

操作：把 `backup.tar.gz` 里 `surge-site/` 目录的全部内容上传即可。
数据更新管道（gen-data.mjs）照旧在本地跑，生成后用对应平台的 CLI 或拖拽重新上传 `data/` 目录。

## 场景 C：数据停更（管道坏了但站还在）

1. 打开本站任意页面看数据日期（首页"更新于"）
2. 手动跑 `node gen-data.mjs`，然后：
   ```
   cd surge-site
   cp ../data/*.json data/ && gzip -k -f data/*.json && cp ../script-search.html index.html
   surge . --domain scriptcat-rank.surge.sh
   ```

## 定时任务参数（重建用）

- 标题：`脚本猫榜单数据刷新与发布`
- 规则（rrule）：
  ```
  DTSTART;TZID=Asia/Shanghai:20261215T020000
  RRULE:FREQ=DAILY;BYHOUR=2,8,14,20;BYMINUTE=0
  ```
- 目标：本会话（this_session）
- 提示词（prompt）：见 `restore/schedule-prompt.txt`（与本手册同目录，直接复制）

## 关键事实备忘

- 主域名：scriptcat-rank.surge.sh　备份域名：scriptcat-backup.surge.sh（自动同步的完整镜像）
- surge 账号：dfg14h@qq.com（密码不在公开备份，重置走邮件流程）
- 数据源：greasyfork.icu（主）、openuserjs.org、userscript.zone、api.github.com
- 备份同步：每次定时巡检成功后自动执行 `bash sync-backup.sh`
- 海外直连（GF 官方/SleazyFork）被墙，需自建 CF Worker 中转，见 DEPLOY-CF.md
