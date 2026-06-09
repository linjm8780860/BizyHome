'use client';

import React from 'react';

export default function CoinDescription() {
  return (
    <div className="w-full mt-12">
      <h2 className="text-2xl font-bold text-white text-center mb-8">BZ币使用说明</h2>
      <div className="mb-6 text-xs text-left">
        BZ币主要用于支付在平台上运行任务所产生的费用，按照任务运行的时间来计算。具体规则如下：
      </div>
      <div className="border border-slate-700 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <tbody>
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">BZ币说明</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>在BizyAir中，BZ币包含银币和金币两种。</li>
                  <li>银币和金币的使用范围，见“BZ币消费说明”。</li>
                </ul>
              </td>
            </tr>
            {/* 计费方式 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 w-48 align-top">
                计费方式
              </td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    本地使用ComfyUI
                    BizyAir节点时，如果节点运行成功，则即时产生费用。费用详情请参考：{' '}
                    <a
                      href="https://docs.bizyair.cn/price/price.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-violet-400 hover:text-violet-300 underline"
                    >
                      [价格说明]
                    </a>
                    。
                  </li>
                  <li>
                    当在云端运行包含BizyAir节点（含第三方API）的工作流/AI应用/API任务时，将同时产生两种类型的费用：
                    <ul className="list-disc ml-6 mt-2 space-y-1">
                      <li>
                        BizyAir节点 （含第三方API调用）：请参考{' '}
                        <a
                          href="https://docs.bizyair.cn/price/price.html"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-violet-400 hover:text-violet-300 underline"
                        >
                          [价格说明]
                        </a>
                        。
                      </li>
                      <li>
                        当运行包含BizyAir节点（含第三方API）的工作流/AI应用/API任务时，将同时产生两种类当运行包含BizyAir节点（含第三方API）的工作流/AI应用/API任务时，将同时产生两种类。
                      </li>
                    </ul>
                  </li>
                  <li>
                    注意事项
                    <ul className="list-disc ml-6 mt-2 space-y-1">
                      <li>准备环境（如下载模型）的时间不包含在计费中。</li>
                      <li>任何节点调用成功，即纳入计费，无论任务最终是否成功。</li>
                      <li>
                        用户主动中断，已运行成功的部分仍然会产生费用。但因平台自身原因导致任务强制中断的，不会产生费用。
                      </li>
                    </ul>
                  </li>
                </ul>
              </td>
            </tr>

            {/* 扣费顺序 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">扣费顺序</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>会优先扣除银币；银币不够时，再扣除金币。</li>
                  <li>对于同一种币，会优先使用快要过期的部分。</li>
                </ul>
              </td>
            </tr>

            {/* BZ币的有效期 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">
                BZ币的有效期
                <div className="text-xs text-gray-400 mt-1">(发放日2025/11/13后的适用)</div>
              </td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>银币：统一为 31 天。</li>
                  <li>会员每日登录获得的金币：有效期为 31 天。</li>
                  <li>单独购买的金币和邀请新用户获得的金币：有效期为 1 年（372 天）。</li>
                  <li>其他活动获取的 BZ 币：请参考对应活动说明。</li>
                </ul>
              </td>
            </tr>

            {/* 特别说明 */}
            <tr>
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">特别说明</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    单独购买的 BZ
                    币只能用于任务消耗，不包含会员专属权益（例如插队加速、去水印等功能）。
                  </li>
                </ul>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
