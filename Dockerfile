# 第一阶段：构建阶段
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/node:22-alpine3.20 AS builder

ARG BUILD_ENV

# 设置工作目录
WORKDIR /app

# 复制应用程序代码
COPY . .

# 安装依赖
RUN npm config set registry https://registry.npmmirror.com && npm install

# 根据BUILD_ENV参数构建不同版本
RUN npm run build:${BUILD_ENV}

# 第二阶段：运行阶段
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/node:22-alpine3.20

# 设置工作目录
WORKDIR /app

# 从构建阶段复制 standalone 应用
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# 暴露端口
EXPOSE 3000

# 使用 standalone server.js 运行应用（Docker 会管理进程）
CMD ["node", "server.js"]