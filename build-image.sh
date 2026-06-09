#!/bin/bash

# 设置默认构建类型
build_env=${BUILD_ENV:-pc}

registry="sf-acr-registry.cn-shanghai.cr.aliyuncs.com"
namespace="siliconflow"
name="bizyair-main"
version=${VERSION}

# 根据构建类型设置镜像标签
image=${registry}/${namespace}/${name}-${build_env}:${version}

echo "Build Env: $build_env"
echo "Image Tag: $image"

# 使用 --build-arg 将构建类型传递给 Docker
docker build -t ${image} --build-arg BUILD_ENV=${build_env} .
docker push ${image}