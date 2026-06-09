#!/bin/sh

# 构建后处理脚本
# 用于在 next build 完成后自动复制 public 和 .next/static 到 standalone 目录
# 这样 PWA 的 Service Worker 文件才能被正确部署

echo ""
echo "🔄 执行构建后处理..."
echo "===================="

# 检查是否为 standalone 模式
if [ ! -d ".next/standalone" ]; then
    echo "⚠️  未检测到 standalone 目录，跳过文件复制"
    echo "   (如果不使用 standalone 模式，这是正常的)"
    exit 0
fi

echo "✅ 检测到 standalone 模式，开始复制文件..."
echo ""

# 复制 public 文件夹（包含 PWA 的 sw.js）
if [ -d "public" ]; then
    echo "📁 复制 public 文件夹..."
    mkdir -p .next/standalone/public
    cp -r public/* .next/standalone/public/ 2>/dev/null || true

    # 验证关键文件
    if [ -f ".next/standalone/public/sw.js" ]; then
        SIZE=$(ls -lh .next/standalone/public/sw.js | awk '{print $5}')
        echo "   ✅ PWA Service Worker (sw.js) 已复制 ($SIZE)"
    else
        echo "   ⚠️  sw.js 未找到 (可能 NODE_ENV 不是 production)"
    fi

    echo "   ℹ️  manifest.json 通过 API route 动态生成 (/manifest.json)"
    echo "   ✅ public 文件夹复制完成"
else
    echo "❌ public 文件夹不存在"
    exit 1
fi

echo ""

# 复制 .next/static 文件夹
if [ -d ".next/static" ]; then
    echo "📁 复制 .next/static 文件夹..."
    mkdir -p .next/standalone/.next/static
    cp -r .next/static/* .next/standalone/.next/static/ 2>/dev/null || true
    echo "   ✅ .next/static 文件夹复制完成"
else
    echo "❌ .next/static 文件夹不存在"
    exit 1
fi

echo ""
echo "===================="
echo "✅ 构建后处理完成！"
echo ""
echo "📦 Standalone 目录已准备就绪："
echo "   - .next/standalone/public/sw.js"
echo "   - .next/standalone/.next/static"
echo "   - manifest.json (通过 API route 动态生成)"
echo ""
