# 接通海外源：部署 CF Worker 中转（5 分钟）

目的：让站点的「GF官方」等被墙的海外源可用。
cf-worker.js 就是中转代码（白名单已配好：greasyfork.org / openuserjs.org / sleazyfork.org 等）。

## 步骤

1. 注册 Cloudflare 免费账号：https://dash.cloudflare.com/sign-up
   （邮箱验证 + 手机验证码，免费，不要信用卡）
2. 登录后左侧栏 Workers & Pages → Create Worker → Create Worker
   （名字随意，如 scriptcat-proxy）
3. 把编辑器里的代码全部删掉，粘贴本目录 cf-worker.js 的全部内容 → Deploy
4. 部署完成后会显示你的 Worker 地址，形如：
   `https://scriptcat-proxy.<你的子域>.workers.dev`
5. 回到脚本猫榜网站 → 顶栏 ⚙️ 齿轮 → 在「中转模板」框里填：
   `https://scriptcat-proxy.<你的子域>.workers.dev/proxy?url={url}`
   （`{url}` 原样保留，它是占位符）→ 确定
6. 勾选「GF官方」重新搜索，通了就完成。

## 安全加固（可选但建议）

Workers 设置 → 变量和机密 → 添加变量：
- 名称 ALLOW_KEY，值随便一串（如 abc123xyz）
然后把中转模板改成：
`https://scriptcat-proxy.<你的子域>.workers.dev/proxy?k=abc123xyz&url={url}`
（没配 ALLOW_KEY 时不带 k 也能用；配了就必须带）

## 说明

- 免费额度：10 万次请求/月，个人用绰绰有余
- Worker 只代理白名单内的域名，不能当通用代理
- 以后想加站点：改 cf-worker.js 顶部的 ALLOW 数组重新 Deploy 即可
