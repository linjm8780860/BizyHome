'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import logo from '@/assets/images/logo.png';
import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import WapSidebar from './WapSidebar';
import { useUserStore } from '@/store/userStore';
// import { encrypt } from '@/lib/encrypt';

declare global {
  interface Window {
    clarity: any;
  }
}

export default function HomeHead() {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [avatarPic, setAvatarPic] = useState(
    'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'
  );

  const getAvatarPic = async () => {
    // 使用 useUserStore 的缓存机制获取用户元数据
    const userData = await useUserStore.getState().fetchUserMetadata();
    if (userData && userData.avatar) {
      if (userData.online_tester) {
        Cookies.set('abtest', 'bza-849c108f-3d91-4600-ae04-65e6d0bc1345', {
          domain: '.bizyair.cn',
        });
      } else {
        Cookies.remove('abtest', { domain: '.bizyair.cn' });
      }
      setAvatarPic(userData.avatar);
    }
  };
  useEffect(() => {
    const authToken = Cookies.get('auth_token');
    setIsAuthenticated(!!authToken);
    try {
      if (window.clarity) {
        if (typeof window.clarity === 'function') {
          window.clarity('event', 'page_load', { page: pathname });
        } else if (window.clarity.event) {
          window.clarity.event('page_load', { page: pathname });
        }
      }
    } catch (err: any) {
      console.log('Clarity event failed safely:', err?.message || String(err));
    }
    getAvatarPic();
  }, [pathname]);

  // 当侧边栏展开时锁死背景页面滚动
  useEffect(() => {
    if (isLeftSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isLeftSidebarOpen]);

  const handleUserClick = () => {
    // 如果用户已登录，跳转到用户中心页面（对应我的）
    // 如果未登录，则跳转到登录页面
    if (isAuthenticated) {
      router.push('/user');
    } else {
      if (sessionStorage.getItem('beforeChangePreviousPage')) {
        sessionStorage.setItem(
          'previousPage',
          sessionStorage.getItem('beforeChangePreviousPage') as string
        );
        sessionStorage.removeItem('beforeChangePreviousPage');
      } else {
        sessionStorage.setItem('previousPage', window.location.href);
      }
      router.push('/wap/login');
    }
  };

  return (
    <>
      <div className="sticky top-0 z-50 bg-[#020617]/95 backdrop-blur-md pt-3 pb-3">
        <div className="h-14 px-4 flex justify-between items-center border border-gray-700 rounded-full mx-3 my-0 bg-[#0f172a]/95">
          <div className="flex items-center gap-2">
            {/* 左三道杠抽屉触发按钮 */}
            <button
              onClick={() => setIsLeftSidebarOpen(true)}
              className="text-slate-400 hover:text-white flex items-center justify-center cursor-pointer p-1"
            >
              <Menu size={20} strokeWidth={1.8} />
            </button>
            <h1 className="m-0 flex items-center cursor-pointer" onClick={() => router.push('/')}>
              <Image aria-hidden src={logo} alt="BizyAir" width={80} height={24} />
            </h1>
          </div>

          <div className="flex items-center">
            {/* 用户头像/登录按钮 */}
            <div className="cursor-pointer pr-1" onClick={handleUserClick}>
              {isAuthenticated ? (
                <img src={avatarPic} alt="" width={28} height={28} className="rounded-full" />
              ) : (
                <div className="h-8 px-3 py-1 rounded-full border border-slate-700 flex justify-center items-center text-xs text-slate-300">
                  登录
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 移动端左侧抽屉式侧边栏 */}
      {isLeftSidebarOpen && (
        <div className="fixed inset-0 z-[100] flex">
          {/* 半透明背景遮罩 */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
            onClick={() => setIsLeftSidebarOpen(false)}
          />
          {/* 抽屉主体与滑出动画 */}
          <div className="relative z-10 animate-slide-in-left h-full">
            <WapSidebar onClose={() => setIsLeftSidebarOpen(false)} />
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slideInLeft {
          from {
            transform: translateX(-100%);
          }
          to {
            transform: translateX(0);
          }
        }
        .animate-slide-in-left {
          animation: slideInLeft 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </>
  );
}
