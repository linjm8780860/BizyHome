import { customFetch } from '@/lib/customFetch';
import Mbvlis from './mbvlis';
export default async function MbvUl() {
  const res = await customFetch('/x/v1/bizy_models/query/selected');
  const order = ['applications', 'models', 'workflows', 'mcps'];
  const mbvMap: any = {
    applications: {
      title: 'AI应用',
      hint: '基于ComfyUI工作流打造，即开即用',
      router: '/community/app',
    },
    models: {
      title: '模型',
      hint: '最新模型，等你使用',
      router: '/community/models',
    },
    workflows: {
      title: '工作流',
      hint: '来自全球专业创作者的分享',
      router: '/community/workflows',
    },
    mcps: {
      title: 'MCP服务器',
      hint: '快速配置，随时调用',
      router: '/community/mcp',
    },
  };
  return (
    <div>
      {order.map(item => (
        <Mbvlis key={item} title={mbvMap[item]} data={res?.data?.[item]} type={item} />
      ))}
    </div>
  );
}
