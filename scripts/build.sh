#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"

cd "${COZE_WORKSPACE_PATH}"

# Vercel 等托管平台在构建前已自行安装好全部依赖（含 devDependencies）。
# 构建环境 NODE_ENV=production，若此处再次执行 pnpm install 会裁剪掉
# devDependencies（typescript/tsup 等），导致 next build 找不到 typescript、
# tsup 打包失败。此外 Vercel 使用自身 serverless 运行时，不需要自定义 server
# 的 tsup 打包产物，因此 Vercel 上只运行 next build。
if [ -n "${VERCEL:-}" ]; then
  echo "Vercel environment detected, running 'next build' only (deps pre-installed)."
  pnpm next build
  exit 0
fi

echo "Installing dependencies..."
pnpm install --prefer-frozen-lockfile --prefer-offline --loglevel debug --reporter=append-only

echo "Building the Next.js project..."
pnpm next build

echo "Bundling server with tsup..."
pnpm tsup src/server.ts --format cjs --platform node --target node20 --outDir dist --no-splitting --no-minify

echo "Build completed successfully!"
