#!/bin/bash

# Standalone 模式构建脚本
# 用于构建和测试 standalone 模式的应用

# 设置默认构建环境
BUILD_ENV=${1:-pc}

echo "Building in standalone mode for environment: $BUILD_ENV"

# 检查 BUILD_ENV 是否为有效值
if [ "$BUILD_ENV" != "pc" ] && [ "$BUILD_ENV" != "pc-uat" ] && [ "$BUILD_ENV" != "wap" ] && [ "$BUILD_ENV" != "wap-uat" ]; then
    echo "错误: BUILD_ENV 必须是 'pc' 或 'pc-uat' 或 'wap' 或 'wap-uat'"
    exit 1
fi

# 构建应用
echo "Building application..."
npm run build:${BUILD_ENV}

# 检查 standalone 文件夹是否存在
if [ ! -d ".next/standalone" ]; then
    echo "错误: standalone 文件夹不存在，请检查 next.config.ts 中的 output 配置"
    exit 1
fi

echo "Standalone build completed successfully!"
echo "Standalone files location: .next/standalone/"
echo "Server file: .next/standalone/server.js"

# 自动复制 public 和 .next/static 文件
echo ""
echo "=== 复制静态资源 ==="

# 复制 public 文件夹（包含 PWA 的 sw.js）
if [ -d "public" ]; then
    echo "复制 public 文件夹到 .next/standalone/public..."
    mkdir -p .next/standalone/public
    cp -r public/* .next/standalone/public/
    echo "✅ public 文件夹复制完成"

    # 验证 sw.js 是否复制成功
    if [ -f ".next/standalone/public/sw.js" ]; then
        echo "✅ PWA Service Worker (sw.js) 已复制"
    else
        echo "⚠️  警告: sw.js 未找到，PWA 可能无法工作"
    fi
else
    echo "⚠️  警告: public 文件夹不存在"
fi

# 复制 .next/static 文件夹
if [ -d ".next/static" ]; then
    echo "复制 .next/static 文件夹到 .next/standalone/.next/static..."
    mkdir -p .next/standalone/.next/static
    cp -r .next/static/* .next/standalone/.next/static/
    echo "✅ .next/static 文件夹复制完成"
else
    echo "⚠️  警告: .next/static 文件夹不存在"
fi

# 显示文件大小对比
echo ""
echo "=== 文件大小对比 ==="
echo "Standalone 文件夹大小:"
du -sh .next/standalone/

echo ""
echo "原始 .next 文件夹大小:"
du -sh .next/

echo ""
echo "=== 部署说明 ==="
echo "✅ standalone 构建和文件复制已完成！"
echo ""
echo "部署步骤："
echo "1. 复制整个 .next/standalone 文件夹到服务器"
echo "2. 在服务器上运行: NODE_ENV=production node server.js"
echo ""
echo "重要提醒："
echo "- 确保服务器上设置了 NODE_ENV=production"
echo "- PWA Service Worker 已包含在 .next/standalone/public/sw.js"
