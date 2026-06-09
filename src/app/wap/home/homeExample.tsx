'use client';
import { Compare } from '@/components/pc/models/compare';
import exampleImage1 from '@/assets/images/exampleImage1.png';
import exampleImage1Hover from '@/assets/images/exampleImage1-hover.png';
import exampleImage2 from '@/assets/images/exampleImage2.png';
import exampleImage2Hover from '@/assets/images/exampleImage2-hover.png';
import exampleImage3 from '@/assets/images/exampleImage3.png';
import exampleImage3Hover from '@/assets/images/exampleImage3-hover.png';

export default function MobileExamples() {
  return (
    <div className="flex flex-col gap-2">
      {/* 示例1 */}
      <div className="rounded-lg p-4">
        <div className="mb-4 flex justify-center">
          <div className="border rounded-xl bg-neutral-900">
            <Compare
              firstImage={exampleImage1.src}
              secondImage={exampleImage1Hover.src}
              firstImageClassName="object-cover object-left-top"
              secondImageClassname="object-cover object-left-top"
              className="h-[780px] w-[780px]"
              slideMode="hover"
            />
          </div>
        </div>
        <p className="text-xl text-slate-300 font-medium mb-2">抠图</p>
        <p className="text-slate-400">
          BizyAir能够自动精准的识别场景中的各类物品，无论是处于前景的细小物件，还是画面中的人物主体，都能迅速且准确地分辨出来。
        </p>
      </div>

      {/* 示例2 */}
      <div className="rounded-lg p-4">
        <div className="mb-4 flex justify-center">
          <div className="border rounded-xl bg-neutral-900">
            <Compare
              firstImage={exampleImage2.src}
              secondImage={exampleImage2Hover.src}
              firstImageClassName="object-cover object-left-top"
              secondImageClassname="object-cover object-left-top"
              className="h-[780px] w-[780px]"
              slideMode="hover"
            />
          </div>
        </div>
        <p className="text-xl text-slate-300 font-medium mb-2">背景图替换</p>
        <p className="text-slate-400">
          它具备极其精准的人物识别能力，能够迅速锁定图片中的人物主体。能够在确保人物保持完全不变的情况下，对背景进行随心所欲的替换。
        </p>
      </div>

      {/* 示例3 */}
      <div className="rounded-lg p-4">
        <div className="mb-4 flex justify-center">
          <div className="border rounded-xl bg-neutral-900">
            <Compare
              firstImage={exampleImage3.src}
              secondImage={exampleImage3Hover.src}
              firstImageClassName="object-cover object-left-top"
              secondImageClassname="object-cover object-left-top"
              className="h-[780px] w-[780px]"
              slideMode="hover"
            />
          </div>
        </div>
        <p className="text-xl text-slate-300 font-medium mb-2">高清修复</p>
        <p className="text-slate-400">
          BizyAir 使用 Flux 的高清修复，它借助强大的 AI
          能力，能够精准地还原图像原本的模样。在处理模糊细节方面，表现堪称卓越。
        </p>
      </div>
    </div>
  );
}
