'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarProps {
  currentPath: string;
  showLogo?: boolean;
}

export default function Sidebar({ currentPath }: SidebarProps) {
  const pathname = usePathname();

  const menuItems = [
    { path: 'official', label: '快速开始', href: '/wap/community/app' },
    { path: 'publicity', label: '工作流', href: '/wap/community/publicity' },
    { path: 'models', label: '模型', href: '/wap/community/models' },
    { path: 'mcp', label: 'MCP', href: '/wap/community/mcp' },
    { path: 'my', label: '我的', href: '/wap/community/my' },
  ];

  const isActive = (item: any) => {
    const isActived = pathname === item.href || currentPath === item.path;
    return isActived;
  };

  const renderSidebarContent = () => {
    return (
      <div className="text-white p-4 pr-0 box-border relative flex gap-1">
        {menuItems.map(item => (
          <Link
            key={item.path}
            href={item.href}
            className={`block cursor-pointer px-3 py-1 rounded-full transition-colors ${
              isActive(item)
                ? 'bg-[#6D28D9] text-white font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="flex items-center gap-1">
              <span className="text-xs">{item.label}</span>
            </span>
          </Link>
        ))}
      </div>
    );
  };

  return renderSidebarContent();
}
