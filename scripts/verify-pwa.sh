#!/bin/bash
# PWA 验证脚本

echo "======================================"
echo "BizyHome PWA 配置验证"
echo "======================================"
echo ""

# 检查 Service Worker
echo "1. 检查 Service Worker 文件..."
if [ -f "public/sw.js" ]; then
    echo "   ✅ sw.js 存在 ($(du -h public/sw.js | cut -f1))"
else
    echo "   ❌ sw.js 不存在"
fi

if [ -f "public/workbox-"*.js ]; then
    echo "   ✅ workbox 运行时存在"
else
    echo "   ❌ workbox 运行时不存在"
fi

echo ""

# 检查 Manifest
echo "2. 检查 PWA Manifest..."
if [ -f "public/manifest.json" ]; then
    echo "   ✅ manifest.json 存在"
    echo "   名称: $(grep -o '"name"[^,]*' public/manifest.json | head -1)"
else
    echo "   ❌ manifest.json 不存在"
fi

echo ""

# 检查图标
echo "3. 检查应用图标..."
if [ -d "public/icons" ]; then
    icon_count=$(find public/icons -name "*.png" -o -name "*.svg" | wc -l)
    echo "   图标数量: $icon_count"
    if [ $icon_count -eq 0 ]; then
        echo "   ⚠️  警告: 需要生成正式图标"
        echo "   临时图标: $(ls public/icons/*.svg 2>/dev/null)"
    fi
else
    echo "   ❌ icons 目录不存在"
fi

echo ""

# 检查配置文件
echo "4. 检查配置文件..."
if grep -q "withPWA" next.config.ts; then
    echo "   ✅ next.config.ts 已配置 PWA"
fi

if grep -q "manifest.*manifest.json" src/app/layout.tsx; then
    echo "   ✅ layout.tsx 已添加 manifest meta"
fi

if grep -q "themeColor" src/app/layout.tsx; then
    echo "   ✅ layout.tsx 已配置主题色"
fi

echo ""
echo "======================================"
echo "验证完成!"
echo "======================================"
echo ""
echo "下一步:"
echo "1. 生成正式图标 (public/icons/)"
echo "2. 运行: npm run build && npm run start"
echo "3. 访问: http://localhost:3000"
echo "4. 打开 DevTools > Application 检查 PWA"
echo ""
