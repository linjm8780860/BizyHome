import type { Metadata } from 'next';
import { normalizeCommunitySection, type CommunitySection } from '@/lib/communityRoutes';

interface CommunityMetadataParams {
  path?: string;
  section?: string;
  isOfficial?: string;
}

const communityMetadataByPath: Record<CommunitySection, Metadata> = {
  app: {
    title: 'AI应用 - 在线体验 AI 创作工具 | BizyAir',
    description:
      '在 BizyAir AI 应用列表发现可直接使用的 AI 绘画、视频、图像处理和 ComfyUI 应用，按热门、最新筛选并快速体验云端 AI 创作。',
    keywords: 'AI应用,在线AI工具,AI创作应用,AI绘画应用,AI视频应用,ComfyUI应用,云端AI创作,BizyAir',
  },
  models: {
    title: '模型库 - LoRA、Checkpoint、ControlNet 模型 | BizyAir',
    description:
      '浏览 BizyAir 模型库中的 LoRA、Checkpoint、ControlNet 等 AI 模型，按类型、基础模型和热度筛选，寻找适合 ComfyUI 创作的模型资源。',
    keywords:
      'AI模型库,ComfyUI模型,LoRA模型,Checkpoint模型,ControlNet模型,Stable Diffusion模型,AI绘画模型,BizyAir',
  },
  workflows: {
    title: '工作流 - ComfyUI 工作流模板与案例 | BizyAir',
    description:
      '在 BizyAir 工作流列表查找可复用的 ComfyUI 工作流模板和创作案例，快速发现 AI 绘画、视频生成和图像处理流程。',
    keywords:
      'ComfyUI工作流,AI工作流,工作流模板,AI绘画工作流,AI视频工作流,图像生成工作流,ComfyUI模板,BizyAir',
  },
  mcp: {
    title: 'MCP服务器 - AI 工具调用与集成资源 | BizyAir',
    description:
      '浏览 BizyAir MCP 服务器列表，发现可用于 AI 应用和智能体的工具调用、数据连接与自动化集成资源，按最新、使用量和收藏筛选。',
    keywords:
      'MCP服务器,MCP Server,AI工具调用,AI智能体工具,AI应用集成,自动化工具,模型上下文协议,BizyAir',
  },
};

const officialWorkflowMetadata: Metadata = {
  title: '官方示例 - ComfyUI 工作流示例 | BizyAir',
  description:
    '查看 BizyAir 官方 ComfyUI 工作流示例，学习 AI 绘画、视频生成和图像处理流程，快速复用稳定的云端 AI 创作方案。',
  keywords: 'ComfyUI官方示例,AI工作流示例,ComfyUI工作流,AI绘画示例,AI视频示例,BizyAir',
};

export function getCommunityMetadata({
  path = 'app',
  section,
  isOfficial,
}: CommunityMetadataParams = {}): Metadata {
  if (path === 'publicity' && (isOfficial === '1' || isOfficial === 'y')) {
    return officialWorkflowMetadata;
  }

  return communityMetadataByPath[normalizeCommunitySection(section || path)];
}
