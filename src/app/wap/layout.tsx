import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BizyAir: 基于ComfyUI的即开即用的云端AI创作空间 - 移动版',
  description: '稳定、高效、变现——云端ComfyUI全托管方案，开放AI应用市场，让创意轻松变现。',
  keywords:
    'Wan,AI Video,ComfyUI,Flux,Krea,Diffusers,StableDiffusion,SD,Comfy workflow,AI,AI App,ipadpter,controlnet,animatediff,liveportrait,image generation,Workflow,LoRA,SD Models,checkpoint,lora,webui,AI image',
  viewport:
    'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover',
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
  },
};

export default function WAPLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="wap-layout">{children}</div>;
}
