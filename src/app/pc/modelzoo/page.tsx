import ModelZoo from '@/components/pc/modelzoo/ModelZoo';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '模型服务 | BizyAir',
};

export default function ModelZooPage() {
  return (
    <div className="h-full min-h-0 flex flex-col">
      <ModelZoo />
    </div>
  );
}
