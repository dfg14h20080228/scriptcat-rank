#!/bin/bash
# 脚本猫榜 · 备份同步：把「完整可恢复镜像」部署到 scriptcat-backup.surge.sh
# 内容 = 可运行的完整站点 + restore/ 恢复包（源码/数据/管道/手册，不含密码）
set -u
SRC=/sdcard/Download/DSH-Go
WS=/root/workspace
B=$SRC/backup-site

PW=$(grep '^密码:' $SRC/surge-credentials.txt 2>/dev/null | awk '{print $2}')
if [ -z "$PW" ]; then echo "无 surge 凭据，跳过备份"; exit 0; fi

rm -rf "$B" && mkdir -p "$B/restore"

# 1) 完整站点镜像（可独立运行）
cp "$SRC/surge-site/index.html" "$B/index.html"
cp "$SRC/sw.js" "$B/sw.js" 2>/dev/null || cp "$SRC/surge-site/sw.js" "$B/sw.js"
cp "$SRC/manifest.json" "$B/manifest.json" 2>/dev/null || cp "$SRC/surge-site/manifest.json" "$B/manifest.json"
cp -r "$SRC/surge-site/icons" "$B/icons"
cp -r "$SRC/data" "$B/data"
(cd "$B/data" && gzip -k -f *.json)

# 2) 恢复包（不含任何凭据）
cp "$SRC/script-search.html" "$B/restore/site-source.html"
cp "$WS/gen-data.mjs" "$B/restore/gen-data.mjs" 2>/dev/null || true
cp "$SRC/cf-worker.js" "$SRC/DEPLOY-CF.md" "$SRC/RESTORE.md" "$B/restore/" 2>/dev/null || true
cp "$WS/sync-backup.sh" "$B/restore/sync-backup.sh" 2>/dev/null || true
printf '{"name":"scriptcat-rank","private":true,"dependencies":{"pinyin-pro":"^3.0.0"}}\n' > "$B/restore/package.json"
cat > "$B/restore/schedule-prompt.txt" <<'PROMPT'
脚本猫榜单数据巡检（自动任务，无需向用户汇报，全部正常就静默结束；不要再检查或自动启动 127.0.0.1:8765 本地服务）：
1) 检查 /sdcard/Download/DSH-Go/data/hot.json 的 generatedAt 字段，若距今超过 20 小时：
   a) 运行 node /root/workspace/gen-data.mjs 刷新榜单数据（约2分钟，含镜像站限流重试）；
   b) 同步部署包并重新发布公网版（数据必须放 data/ 子目录）：
      cd /sdcard/Download/DSH-Go/surge-site
      rm -f hot.json hot.json.gz top.json top.json.gz new.json new.json.gz index.json index.json.gz
      cp ../data/*.json data/ && gzip -k -f data/*.json && cp ../script-search.html index.html
      PW=$(grep '^密码:' ../surge-credentials.txt | awk '{print $2}')
      SURGE_LOGIN=dfg14h@qq.com SURGE_PASSWORD="$PW" surge . --domain scriptcat-rank.surge.sh
   c) 发布后同步备份镜像：bash /root/workspace/sync-backup.sh
   d) 部署后验证 https://scriptcat-rank.surge.sh/data/hot.json.gz?v=时间戳 的 generatedAt 已是最新（CDN 可能有几分钟延迟，等 1 分钟最多重试一次）。
2) 任何一步失败就在回复里简短说明失败原因，不重试超过一次。
PROMPT

# 3) 打包完整镜像（只含项目文件，绝不含用户个人文件；先打到暂存目录）
STAGE=$(mktemp -d)/staging
mkdir -p "$STAGE"
cd "$SRC"
cp script-search.html cf-worker.js DEPLOY-CF.md RESTORE.md sync-backup.sh "$STAGE"/ 2>/dev/null
cp surge-site/sw.js surge-site/manifest.json "$STAGE"/ 2>/dev/null
cp -r surge-site/icons "$STAGE/icons" 2>/dev/null
cp -r data "$STAGE/data"
cp "$WS/gen-data.mjs" "$WS/package.json" "$STAGE"/ 2>/dev/null || true
tar czf "$B/restore/backup.tar.gz" -C "$STAGE" .
rm -rf "$(dirname "$STAGE")"

# 4) 部署备份镜像
SURGE_LOGIN=dfg14h@qq.com SURGE_PASSWORD="$PW" surge "$B" --domain scriptcat-backup.surge.sh
echo "✅ 备份镜像已同步 $(date -u +%FT%TZ)"
