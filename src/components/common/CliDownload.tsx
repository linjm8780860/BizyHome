'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Download, Terminal, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import windowsIcon from '@/assets/images/window-icon.svg';
import macosIcon from '@/assets/images/macos-icon.svg';
import linuxIcon from '@/assets/images/linux-icon.svg';

interface CliPlatform {
  filename: string;
  url: string;
  checksum: string;
}

interface CliManifest {
  latest_version: string;
  releases: {
    [version: string]: {
      version: string;
      release_date: string;
      platforms: {
        [platform: string]: CliPlatform;
      };
    };
  };
}

interface CliDownloadProps {
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export default function CliDownload({
  className,
  variant = 'outline',
  size = 'sm',
}: CliDownloadProps) {
  const { toast } = useToast();
  const [cliManifest, setCliManifest] = useState<CliManifest | null>(null);
  const [isLoadingCli, setIsLoadingCli] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  // 获取 CLI 工具 manifest
  const getCliManifest = async () => {
    if (cliManifest) return;

    setIsLoadingCli(true);
    try {
      const response = await fetch('https://storage.bizyair.cn/cli/releases/manifest.json');
      if (!response.ok) {
        throw new Error('获取 CLI 工具信息失败');
      }
      const data: CliManifest = await response.json();
      setCliManifest(data);
    } catch (error) {
      console.error('获取 CLI 工具信息失败:', error);
      toast({
        variant: 'destructive',
        title: '错误',
        duration: 3000,
        className: 'bg-red-600/20 text-red-400',
        description: '获取 CLI 工具信息失败，请稍后重试',
      });
    } finally {
      setIsLoadingCli(false);
    }
  };

  // 格式化平台名称
  const formatPlatformName = (platform: string): string => {
    const platformMap: { [key: string]: string } = {
      'linux-amd64': 'Linux AMD64',
      'linux-arm64': 'Linux ARM64',
      'macos-amd64': 'MacOS Intel',
      'macos-arm64': 'MacOS Apple Silicon',
      'windows-amd64': 'Windows x64',
    };
    return platformMap[platform] || platform;
  };

  // 获取平台图标
  const getPlatformIcon = (platform: string): React.ReactNode => {
    if (platform.includes('windows'))
      return <img src={windowsIcon.src} alt="Windows" className="w-4 h-4" />;
    if (platform.includes('macos'))
      return <img src={macosIcon.src} alt="macOS" className="w-5 h-5" />;
    if (platform.includes('linux'))
      return <img src={linuxIcon.src} alt="Linux" className="w-5 h-5" />;
    return '💻';
  };

  // 获取平台排序优先级
  const getPlatformPriority = (platform: string): number => {
    if (platform.includes('windows')) return 0;
    if (platform.includes('macos')) return 1;
    if (platform.includes('linux')) return 2;
    return 999; // 未知平台排在最后
  };

  // 下载 CLI 工具
  const downloadCli = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setIsPopoverOpen(false);
    toast({
      title: '下载已开始',
      description: `正在下载 ${filename}`,
      variant: 'default',
      duration: 3000,
      className: 'bg-green-600/20 text-green-400',
    });
  };

  const handleOpenChange = (open: boolean) => {
    setIsPopoverOpen(open);
    if (open && !cliManifest) {
      getCliManifest();
    }
  };

  const platforms = cliManifest?.releases[cliManifest.latest_version]?.platforms || {};

  return (
    <Popover open={isPopoverOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          <Terminal className="w-4 h-4 mr-2" />
          使用命令行工具发布
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-lg">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-700/50">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-purple-600/20 rounded-lg">
                <Terminal className="w-4 h-4 text-purple-400" />
              </div>
              <div className="flex-1">
                {/* <h4 className="font-semibold text-sm text-white">CLI 工具下载</h4> */}
                {cliManifest && (
                  <div className="flex items-center justify-between w-full">
                    <p className="text-xs text-slate-400 mt-0.5">
                      最新版本: {cliManifest.latest_version}
                    </p>
                    <a
                      className="text-xs text-blue-400 mt-0.5 pr-2 hover:text-white transition-colors"
                      href="https://docs.bizyair.cn/tools/CLI.html"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      如何使用?
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-3 max-h-[400px] overflow-y-auto">
            {isLoadingCli ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Loader2 className="w-8 h-8 text-purple-400 animate-spin mb-3" />
                <p className="text-sm text-slate-400">加载中...</p>
              </div>
            ) : cliManifest && Object.keys(platforms).length > 0 ? (
              <div className="space-y-2">
                {Object.entries(platforms)
                  .sort(([platformA], [platformB]) => {
                    const priorityA = getPlatformPriority(platformA);
                    const priorityB = getPlatformPriority(platformB);
                    if (priorityA !== priorityB) {
                      return priorityA - priorityB;
                    }
                    // 如果平台相同，按名称排序
                    return platformA.localeCompare(platformB);
                  })
                  .map(([platform, platformData]) => (
                    <button
                      key={platform}
                      onClick={() => downloadCli(platformData.url, platformData.filename)}
                      className="w-full group relative overflow-hidden rounded-lg bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 hover:border-purple-500/50 transition-all duration-200 p-3 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="text-2xl flex-shrink-0">{getPlatformIcon(platform)}</div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-white mb-1">
                              {formatPlatformName(platform)}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {platformData.filename}
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0 ml-2">
                          <div className="p-1.5 rounded-md bg-purple-600/10 group-hover:bg-purple-600/20 transition-colors">
                            <Download className="w-4 h-4 text-purple-400 group-hover:text-purple-300 transition-colors" />
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="p-3 bg-slate-700/50 rounded-lg mb-3">
                  <Terminal className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-sm text-slate-400">无法加载下载信息</p>
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
