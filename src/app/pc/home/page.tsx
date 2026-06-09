import Image from 'next/image';
import bizyairAdvertising_1 from '@/assets/images/bizyair-advertising/bizyair_advertising_1.png';
import bizyairAdvertising_2 from '@/assets/images/bizyair-advertising/bizyair_advertising_2.png';
import bizyairAdvertising_3 from '@/assets/images/bizyair-advertising/bizyair_advertising_3.png';
import bizyairAdvertising_4 from '@/assets/images/bizyair-advertising/bizyair_advertising_4.png';
import bizyairAdvertising_5 from '@/assets/images/bizyair-advertising/bizyair_advertising_5.png';

import Slideshow from './slideshow';
import Navlist from './navlist';
import MbvUl from './mbvUl';
import OpenSourceEcosystem from './openSourceEcosystem';
import { Github } from 'lucide-react';
import HomeFoot from '@/components/pc/models/homeFoot';
export default function PCHomePage() {
  return (
    <div className="h-full min-w-0 overflow-y-auto scrollbar-custom bg-slate-950/90">
      <div className="min-w-0 pr-8 pl-8 pt-[20px] relative bg-slate-950/90">
        <Slideshow />
        <Navlist />
        <MbvUl />
        <div className="flex pt-[80px]">
          <h3 className="text-[28px] font-medium shrink-0 pr-4">BizyAirPlus ComfyUI插件</h3>
          <p className="text-base mt-2 w-full flex justify-between items-center text-slate-400">
            <span>将云端GPU资源与本地Comfy UI无缝连接，开启“AI 创作新范式”</span>
            <a
              className="cursor-pointer font-bold flex items-center gap-2 hover:text-white"
              href="https://github.com/siliconflow/BizyAirPlus"
              target="_blank"
            >
              <span>立即使用</span>
              <Github className="w-4 h-4" />
              &gt;
            </a>
          </p>
        </div>
      </div>
      <div>
        <Image
          className="w-full h-auto mt-10"
          src={bizyairAdvertising_1}
          alt="bizyair-advertising"
          width={1052}
          height={100}
          quality={100}
          unoptimized
        ></Image>
        <Image
          className="w-full h-auto"
          src={bizyairAdvertising_2}
          alt="bizyair-advertising"
          width={1052}
          height={100}
          quality={100}
          unoptimized
        ></Image>
        <Image
          className="w-full h-auto"
          src={bizyairAdvertising_3}
          alt="bizyair-advertising"
          width={1052}
          height={100}
          quality={100}
          unoptimized
        ></Image>
        <Image
          className="w-full h-auto"
          src={bizyairAdvertising_4}
          alt="bizyair-advertising"
          width={1052}
          height={100}
          quality={100}
          unoptimized
        ></Image>
        <Image
          className="w-full h-auto"
          src={bizyairAdvertising_5}
          alt="bizyair-advertising"
          width={1052}
          height={100}
          quality={100}
          unoptimized
        ></Image>
        {/* <Image
          className="w-full h-auto mt-10"
          src={bizyairAdvertising}
          alt="bizyair-advertising"
          width={1052}
          height={655}
        /> */}
      </div>
      <OpenSourceEcosystem />
      <HomeFoot />
    </div>
  );
}
