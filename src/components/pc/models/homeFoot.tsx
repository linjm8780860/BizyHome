import Image from 'next/image';
import logo from '@/assets/images/logo.png';
import appIcon1 from '@/assets/images/app-icon1.svg';
import appIcon3 from '@/assets/images/app-icon3.svg';
// import appIcon4 from '@/assets/images/app-icon4.svg';
// import appIcon5 from '@/assets/images/app-icon5.svg';
import codeIcon from '@/assets/images/code.png';
// import { cn } from '@/utils/utils';
import qqIcon from '@/assets/images/qq-code.jpg';
import footIcon from '@/assets/images/foot-icon.png';
// import appLogo from '@/assets/images/app-logo-svg.svg';
// import footIcon from '@/assets/images/foot-icon.svg';

export default function HomeFoot({ className }: { className?: string }) {
  return (
    <div className={'bg-slate-950 pt-14 border-t border-slate-800' + className}>
      <div className="w-10/12 mx-auto flex justify-between gap-16">
        <div className="pt-4 flex flex-col justify-between">
          <h1>
            <Image aria-hidden src={logo} alt="" width={132} height={40} />
          </h1>
          <div className="flex gap-4 mt-4">
            <a href="https://space.bilibili.com/476736159" target="_blank">
              <Image src={appIcon1} alt="" width={24} height={24} />
            </a>
            {/* <Image src={appIcon2} alt="" width={24} height={24} /> */}
            <a
              href="https://www.xiaohongshu.com/user/profile/64747711000000000f005ee5"
              target="_blank"
            >
              <Image src={appIcon3} alt="" width={24} height={24} />
            </a>
            {/* <Image src={appIcon4} alt="" width={24} height={24} />
            <Image src={appIcon5} alt="" width={24} height={24} /> */}
          </div>
        </div>
        <ul className="flex justify-between flex-1 max-w-xl">
          <li>
            <p className="text-xs">下载</p>
            <p className="text-slate-400 text-sm mt-4">
              <a
                className="text-slate-400"
                href="https://github.com/siliconflow/BizyAir/"
                target="_blank"
                rel="noopener noreferrer"
              >
                BizyAir
              </a>
            </p>
            {/* <p className="text-slate-400 text-sm mt-4">
              <a
                className="text-slate-400"
                href="https://bizy-air.oss-cn-beijing.aliyuncs.com/bizylink/BizyLink-Setup-latest.exe"
                target="_blank"
                rel="noopener noreferrer"
              >
                BizyLink
              </a>
            </p> */}
          </li>
          <li>
            <p className="text-xs">法律</p>
            <p className="text-slate-400 text-sm mt-4">
              <a
                className="text-slate-400"
                href="https://bizyair.cn/user-agreement"
                target="_blank"
              >
                用户协议
              </a>
            </p>
            <p className="text-slate-400 text-sm mt-4">
              <a
                className="text-slate-400"
                href="https://bizyair.cn/privacy-policy"
                target="_blank"
              >
                隐私政策
              </a>
            </p>
            {/* <p className="text-slate-400 text-sm mt-4">
              <a className="text-slate-400" href="mailto:jubao@siliconflow.cn" target="_blank">举报通道</a>
            </p> */}
          </li>
          <li>
            <p className="text-xs">联系我们</p>
            <div className="text-slate-400 text-sm mt-4 flex gap-4 flex-col w-[220px]">
              <div className="flex items-center">
                <span className="text-slate-400">业务咨询：</span>
                <a
                  href="https://siliconflow.feishu.cn/share/base/form/shrcnxIMbsUUDf7xjrRIjenRYoh?hide_user_id=1&amp;prefill_user_id="
                  target="_blank"
                  className="text-[#6E29F6]"
                >
                  需求反馈
                </a>
              </div>
              <div className="flex items-center">
                <span className="text-slate-400">市场合作：</span>
                <a href="mailto:contact@siliconflow.cn" target="_blank" className=" text-[#6E29F6]">
                  contact@siliconflow.cn
                </a>
              </div>
              <div className="flex items-start">
                <p className="text-slate-400">
                  地址：北京市海淀区中关村东路 1 号院 8 号楼 D 座 23 层 2301
                </p>
              </div>
            </div>
            {/* <p className="text-slate-400 text-sm mt-4">建议反馈</p> */}
          </li>
        </ul>
        <div className="flex gap-10">
          <div>
            <p className="text-slate-400 text-sm ">关注官方公众号</p>
            <Image
              className="mt-5 rounded-md w-[112px] h-[112px]"
              src={codeIcon}
              alt=""
              width={112}
              height={112}
            />
          </div>
          <div>
            <p className="text-slate-400 text-sm ">加入BizyAir QQ群</p>
            <Image
              className="mt-5 rounded-md w-[112px] h-[112px]"
              src={qqIcon}
              alt=""
              width={112}
              height={112}
            />
          </div>
        </div>
      </div>
      <div className="mt-16 border-t-[1px] border-slate-800 py-4 flex justify-between w-full gap-4 pl-16 pr-8">
        <p className="text-slate-500 text-sm">© 北京硅基流动科技有限公司 2026 版权所有</p>
        <p className="text-slate-500 text-sm flex items-center gap-2">
          <Image src={footIcon} alt="" width={16} height={16} />
          <a
            className="text-slate-z00"
            href="https://beian.mps.gov.cn/#/query/webSearch?code=11010802044458"
            target="_blank"
            rel="noopener noreferrer"
          >
            京公网安备11010802044458
          </a>
          <a className="text-slate-500" href="https://beian.miit.gov.cn/" target="_blank">
            京ICP备2024051511号-5
          </a>
          <span className="text-slate-500">网信算备110108938224101250021号</span>
        </p>
      </div>
    </div>
  );
}
