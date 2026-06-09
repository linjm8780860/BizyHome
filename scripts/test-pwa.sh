#!/bin/bash

echo "🔍 PWA 测试诊断脚本"
echo "===================="
echo ""

# 1. 检查 Service Worker 文件
echo "1️⃣ 检查 Service Worker 文件是否存在："
if [ -f "public/sw.js" ]; then
    echo "   ✅ public/sw.js 存在 ($(ls -lh public/sw.js | awk '{print $5}'))"
else
    echo "   ❌ public/sw.js 不存在 - 需要运行 npm run build"
fi

if [ -f "public/workbox-"*.js ]; then
    echo "   ✅ workbox 文件存在"
else
    echo "   ❌ workbox 文件不存在"
fi

echo ""

# 2. 检查当前运行的进程
echo "2️⃣ 检查当前运行的 Next.js 进程："
if ps aux | grep -i "next dev" | grep -v grep > /dev/null; then
    echo "   ⚠️  检测到开发模式 (next dev) 正在运行"
    echo "   ❌ PWA 在开发模式下被禁用！"
    echo ""
    echo "   👉 请停止开发服务器，然后运行："
    echo "      npm run build && npm run start"
elif ps aux | grep -i "next start" | grep -v grep > /dev/null; then
    echo "   ✅ 生产模式 (next start) 正在运行"
else
    echo "   ⚠️  没有检测到运行中的 Next.js 进程"
    echo ""
    echo "   👉 请运行："
    echo "      npm run build && npm run start"
fi

echo ""

# 3. 检查配置文件
echo "3️⃣ 检查 PWA 配置："
if grep -q "disable: process.env.NODE_ENV !== 'production'" next.config.ts; then
    echo "   ✅ PWA 配置正确 (仅在生产环境启用)"
else
    echo "   ⚠️  PWA 配置可能有问题"
fi

echo ""

# 4. 检查 storage.bizyair.cn 的 URL 模式
echo "4️⃣ 检查图片 URL 模式配置："
if grep -q "storage\[.-\].*\.bizyair\.cn\|storage\.bizyair\.cn" next.config.ts; then
    echo "   ✅ storage.bizyair.cn URL 模式已配置"
else
    echo "   ❌ storage.bizyair.cn URL 模式未找到"
fi

echo ""
echo "===================="
echo ""

# 给出操作建议
echo "📋 下一步操作："
echo ""
if ps aux | grep -i "next dev" | grep -v grep > /dev/null; then
    echo "1. 停止当前开发服务器 (Ctrl+C)"
    echo "2. 运行: npm run build"
    echo "3. 运行: npm run start"
    echo "4. 访问: http://localhost:3000/pc/community"
    echo "5. 打开 DevTools > Application > Service Workers"
    echo "6. 确认看到 'activated and is running'"
    echo "7. 访问: Application > Cache Storage > images-v1"
    echo "8. 滚动页面加载图片，查看缓存中是否有图片"
else
    if [ ! -f "public/sw.js" ]; then
        echo "1. 运行: npm run build"
        echo "2. 运行: npm run start"
    else
        echo "1. 运行: npm run start"
    fi
    echo "2. 访问: http://localhost:3000/pc/community"
    echo "3. 打开 DevTools > Application > Service Workers"
fi

echo ""
echo "💡 提示: 必须在生产模式 (npm run start) 下测试 PWA！"
