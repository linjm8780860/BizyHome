#!/bin/bash

echo "🔍 PWA 构建验证脚本"
echo "===================="
echo ""

# 检查 public 目录下的 SW 文件
echo "1️⃣ 检查本地构建产物："
if [ -f "public/sw.js" ]; then
    SIZE=$(ls -lh public/sw.js | awk '{print $5}')
    echo "   ✅ public/sw.js 存在 ($SIZE)"
    echo "   首行内容: $(head -c 200 public/sw.js)"
else
    echo "   ❌ public/sw.js 不存在"
    echo "   ⚠️  这意味着构建时 PWA 没有被生成！"
fi
echo ""

# 检查 .next/standalone 目录（如果使用 output: 'standalone'）
echo "2️⃣ 检查 standalone 构建产物："
if [ -d ".next/standalone" ]; then
    echo "   ✅ .next/standalone 目录存在"

    if [ -d ".next/standalone/public" ]; then
        echo "   ✅ .next/standalone/public 目录存在"

        if [ -f ".next/standalone/public/sw.js" ]; then
            echo "   ✅ .next/standalone/public/sw.js 存在"
        else
            echo "   ❌ .next/standalone/public/sw.js 不存在"
            echo "   🔧 需要手动复制: cp -r public/* .next/standalone/public/"
        fi
    else
        echo "   ❌ .next/standalone/public 目录不存在"
        echo "   🔧 需要手动创建并复制: mkdir -p .next/standalone/public && cp -r public/* .next/standalone/public/"
    fi
else
    echo "   ⚠️  .next/standalone 目录不存在"
fi
echo ""

# 检查 .next/static 目录
echo "3️⃣ 检查 static 目录："
if [ -d ".next/static" ]; then
    echo "   ✅ .next/static 目录存在"
else
    echo "   ❌ .next/static 目录不存在"
fi
echo ""

# 检查配置
echo "4️⃣ 检查 next.config.ts 配置："
echo "   output: $(grep "output:" next.config.ts | head -1)"
echo "   assetPrefix: $(grep "assetPrefix:" next.config.ts | head -1)"
echo "   PWA disable: $(grep "disable:" next.config.ts | head -1)"
echo ""

echo "===================="
echo ""
echo "📋 诊断建议："
echo ""

if [ ! -f "public/sw.js" ]; then
    echo "❌ Service Worker 没有生成！"
    echo ""
    echo "可能原因："
    echo "1. 构建时 NODE_ENV 不是 'production'"
    echo "2. next-pwa 没有正确安装"
    echo ""
    echo "解决方案："
    echo "1. 运行: NODE_ENV=production npm run build"
    echo "2. 检查构建日志中是否有 [PWA] 相关输出"
    echo ""
elif [ -f ".next/standalone/public/sw.js" ]; then
    echo "✅ Service Worker 已生成并在 standalone 目录中"
    echo ""
    echo "部署建议："
    echo "1. 确保部署的是 .next/standalone 目录"
    echo "2. 确保 public 目录和 .next/static 目录都被正确复制"
elif [ ! -f ".next/standalone/public/sw.js" ] && [ -f "public/sw.js" ]; then
    echo "⚠️  Service Worker 在 public 目录，但不在 standalone 目录"
    echo ""
    echo "解决方案："
    echo "1. 运行: mkdir -p .next/standalone/public && cp -r public/* .next/standalone/public/"
    echo "2. 或者修改部署脚本，确保复制 public 目录"
fi

echo ""
echo "💡 Next.js standalone 模式部署要求："
echo "   - 部署 .next/standalone 目录"
echo "   - 手动复制 public 目录到 .next/standalone/public"
echo "   - 手动复制 .next/static 目录到 .next/standalone/.next/static"
