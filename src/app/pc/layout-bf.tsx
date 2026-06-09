import type { Metadata } from 'next';
import LayoutWrapper from './layout-components/LayoutWrapper';

export const metadata: Metadata = {
  title: 'BizyAir: 基于ComfyUI的即开即用的云端AI创作空间',
  description: '稳定、高效、变现——云端ComfyUI全托管方案，开放AI应用市场，让创意轻松变现。',
  keywords:
    'Wan,AI Video,ComfyUI,Flux,Krea,Diffusers,StableDiffusion,SD,Comfy workflow,AI,AI App,ipadpter,controlnet,animatediff,liveportrait,image generation,Workflow,LoRA,SD Models,checkpoint,lora,webui,AI image',
};

export default function PCLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <LayoutWrapper>{children}</LayoutWrapper>;
}
