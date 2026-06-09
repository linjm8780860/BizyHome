import Image from 'next/image';
import logo from '@/assets/images/logo.png';
import appIcon1 from '@/assets/images/app-icon1.svg';
import appIcon3 from '@/assets/images/app-icon3.svg';
import codeIcon from '@/assets/images/code.png';
import qqIcon from '@/assets/images/qq-code.jpg';
import footIcon from '@/assets/images/foot-icon.png';

export default function HomeFoot() {
  const renderFooterContent = () => {
    return (
      <div className="w-full flex justify-center bg-[#1E293B]">
        <div
          className="flex flex-col items-start bg-[#1E293B] text-slate-300 text-[13px] leading-relaxed p-4 w-[412px] h-[626px] gap-5 box-border relative self-stretch"
          style={{
            display: 'flex',
            padding: '16px',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '20px',
            alignSelf: 'stretch',
            background: 'var(--slate-800, #1E293B)',
            height: '626px',
            width: '412px',
          }}
        >
          {/* Logo */}
          <div className="mb-0.5">
            <Image
              aria-hidden
              src={logo}
              alt="BizyAir"
              width={110}
              height={32}
              className="object-contain"
            />
          </div>

          {/* 下载 */}
          <div className="flex items-center gap-1.5 text-slate-300">
            <span className="text-slate-400">下载：</span>
            <a
              href="https://github.com/siliconflow/BizyAir/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:underline"
            >
              BizyAir
            </a>
          </div>

          {/* 法律 */}
          <div className="flex items-center gap-1 text-slate-300">
            <span className="text-slate-400">法律：</span>
            <a
              href="https://bizyair.cn/user-agreement"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:underline"
            >
              《用户协议》
            </a>
            <a
              href="https://bizyair.cn/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:underline"
            >
              《隐私政策》
            </a>
          </div>

          {/* 联系我们 */}
          <div className="flex flex-col gap-1.5 w-full">
            <div className="text-slate-200 font-semibold text-[13px]">联系我们</div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">业务咨询：</span>
              <a
                href="https://siliconflow.feishu.cn/share/base/form/shrcnxIMbsUUDf7xjrRIjenRYoh?hide_user_id=1&amp;prefill_user_id="
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:underline font-medium"
              >
                需求反馈
              </a>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">市场合作：</span>
              <a
                href="mailto:contact@siliconflow.cn"
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:underline font-medium"
              >
                contact@siliconflow.cn
              </a>
            </div>
            <div className="text-slate-400 leading-normal mt-0.5 text-xs">
              地址：北京市海淀区中关村东路 1 号院 8 号楼 D 座 23 层 2301
            </div>
          </div>

          {/* Social Icons */}
          <div className="flex gap-4 items-center mt-0.5">
            <a
              href="https://space.bilibili.com/476736159"
              target="_blank"
              rel="noopener noreferrer"
              className="opacity-70 hover:opacity-100 transition-opacity"
            >
              <Image
                src={appIcon1}
                alt="Bilibili"
                width={22}
                height={22}
                className="object-contain"
              />
            </a>
            <a
              href="https://www.xiaohongshu.com/user/profile/64747711000000000f005ee5"
              target="_blank"
              rel="noopener noreferrer"
              className="opacity-70 hover:opacity-100 transition-opacity"
            >
              <Image
                src={appIcon3}
                alt="小红书"
                width={22}
                height={22}
                className="object-contain"
              />
            </a>
          </div>

          {/* QRs */}
          <div className="flex justify-between items-center w-full gap-4 mt-1">
            <div className="text-center flex-1 flex flex-col items-center gap-1.5">
              <span className="text-slate-300 text-xs">关注官方公众号</span>
              <Image
                src={codeIcon}
                alt="公众号"
                width={100}
                height={100}
                className="rounded-lg border border-slate-700/60 object-contain w-24 h-24"
              />
            </div>
            <div className="text-center flex-1 flex flex-col items-center gap-1.5">
              <span className="text-slate-300 text-xs">加入BizyAir QQ群</span>
              <Image
                src={qqIcon}
                alt="QQ群"
                width={100}
                height={100}
                className="rounded-lg border border-slate-700/60 object-contain w-24 h-24"
              />
            </div>
          </div>

          {/* Divider */}
          <div className="w-full h-[1px] bg-slate-700/50 mt-1 mb-0.5" />

          {/* Compliance and Copyright */}
          <div className="flex flex-col gap-1 w-full text-slate-400 text-xs">
            <div>© 北京硅基流动科技有限公司 2026 版权所有</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Image src={footIcon} alt="" width={16} height={16} className="object-contain" />
              <a
                href="https://beian.mps.gov.cn/#/query/webSearch?code=11010802044458"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-300 transition-colors"
              >
                京公网安备11010802044458
              </a>
            </div>
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-300 transition-colors"
            >
              京ICP备2024051511号-1
            </a>
            <div className="text-[11px] text-slate-500">增值电信业务经营许可证:京B2-20242084</div>
          </div>
        </div>
      </div>
    );
  };

  return renderFooterContent();
}
