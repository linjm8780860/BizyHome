import { NextResponse } from 'next/server';

const data = [
  { id: 1, name: 'LoRA', value: 'LoRA' },
  { id: 2, name: 'Controlnet', value: 'Controlnet' },
  { id: 3, name: 'Checkpoint', value: 'Checkpoint' },
  { id: 4, name: 'VAE', value: 'VAE' },
  { id: 5, name: 'UNet', value: 'UNet' },
  { id: 6, name: 'CLIP', value: 'CLIP' },
  { id: 7, name: 'Upscaler', value: 'Upscaler' },
  { id: 8, name: 'Detection', value: 'Detection' },
  { id: 9, name: 'Other', value: 'Other' },
];

export async function GET() {
  return NextResponse.json({
    code: 20000,
    data,
  });
}
