'use client';

import React from 'react';

export default function MembershipDescription() {
  return (
    <div className="w-full mt-12">
      <h2 className="text-2xl font-bold text-white text-center mb-8">会员说明</h2>
      <div className="border border-slate-700 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <tbody>
            {/* 资源配置 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 w-48 align-top">
                资源配置
              </td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>平台运行AI 应用和工作流，默认使用共享队列资源池，保底调度24G 机器。</li>
                </ul>
              </td>
            </tr>
            {/* BZ币说明 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">BZ币说明</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>在BizyAir中，BZ币包含银币和金币两种。</li>
                  <li>银币和金币的使用范围，见“BZ币消费说明”。</li>
                </ul>
              </td>
            </tr>
            {/* 赠币说明 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">赠币说明</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>平台提供每日登录赠币和邀请新用户赠币两种。</li>
                  <li>
                    用户每日首次使用BizyAir时（含插件）
                    会获赠BZ币（免费版获赠银币、付费版获赠银币和金币），每日一次，有效期为领取后的31天。
                  </li>
                </ul>
              </td>
            </tr>

            {/* BZ币消费说明 */}
            <tr className="border-b border-slate-700">
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">BZ币消费说明</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    当运行包含BizyAir节点（含第三方API）的工作流/AI应用/API任务时，将同时产生两种类型的费用：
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
                      <li>非BizyAir节点，按运行耗时收费。每秒钟花费 2 个 BZ 币。</li>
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
                  <li>执行任务时，会优先扣除银币；银币不够时，再扣除金币。</li>
                  <li>对于每一种币，系统会优先使用快要过期的部分。</li>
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

            {/* 会员说明 */}
            <tr>
              <td className="bg-slate-800/50 text-white font-medium p-4 align-top">会员说明</td>
              <td className="text-gray-300 p-4">
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    购买会员套餐后，套餐立刻生效，并会立刻发放当日赠送的金币，不足一日的，以一日计。
                  </li>
                  <li>更换套餐时，会先按剩余天数退款，再购买新的套餐。每月仅可更换一次。</li>
                </ul>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
