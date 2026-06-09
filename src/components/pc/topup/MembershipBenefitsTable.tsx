'use client';

import React from 'react';
import Image from 'next/image';
import trueIcon from '@/assets/images/user_level/trueIcon.svg';
import falseIcon from '@/assets/images/user_level/falseIcon.svg';
import { highlightNumbers } from '@/utils/reactUtils';

interface BenefitContent {
  user_level: number;
  name?: string;
  value_str: string;
}

interface Benefit {
  name: string;
  description?: string;
  contents: BenefitContent[];
}

interface MembershipBenefitsTableProps {
  data: {
    benefits: Benefit[];
  } | null;
  selectedUserLevel?: number; // 当前选中的会员等级
}

export default function MembershipBenefitsTable({
  data,
  selectedUserLevel,
}: MembershipBenefitsTableProps) {
  if (!data || !data.benefits || data.benefits.length === 0) {
    return null;
  }

  const { benefits } = data;
  // 第一行是表头
  const headers = benefits[0]?.contents || [];
  // 后续行是权益内容
  const rows = benefits.slice(1);

  // 渲染单元格内容
  const renderCellContent = (valueStr: string, isHighlighted: boolean = false) => {
    if (valueStr === 'true') {
      return (
        <div className="flex justify-center">
          <Image src={trueIcon} width={24} height={24} alt="是" />
        </div>
      );
    }
    if (valueStr === 'false') {
      return (
        <div className="flex justify-center">
          <Image src={falseIcon} width={24} height={24} alt="否" />
        </div>
      );
    }
    const lines = valueStr.split('\n');
    // 如果是高亮列，使用高亮数字显示
    if (isHighlighted) {
      return (
        <div className="flex justify-center">
          <div className="whitespace-pre-wrap text-left">
            {lines.map((line, index) => (
              <React.Fragment key={index}>
                {index > 0 && <br />}
                {highlightNumbers(line)}
              </React.Fragment>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="flex justify-center">
        <div className="whitespace-pre-wrap text-left">{valueStr}</div>
      </div>
    );
  };

  return (
    <div className="w-full mt-12 mb-12">
      <h2 className="text-2xl font-bold text-white text-center mb-8">会员权益</h2>
      <div className="border border-slate-700 rounded-lg overflow-hidden">
        <table className="w-full table-fixed">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="bg-slate-800/50 text-white font-medium p-4 text-left w-48 border-r border-slate-700">
                {benefits[0]?.name || '权益'}
              </th>
              {headers.map((header, index) => {
                const isHighlighted = selectedUserLevel && header.user_level === selectedUserLevel;
                return (
                  <th
                    key={index}
                    className={`font-medium p-4 text-center ${
                      index < headers.length - 1 ? 'border-r border-slate-700' : ''
                    }`}
                    style={{
                      backgroundColor: isHighlighted ? '#06222f' : 'rgba(30, 41, 59, 0.5)',
                      color: isHighlighted ? '#08f6f7' : 'white',
                    }}
                  >
                    {header.name || header.value_str}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((benefit, rowIndex) => (
              <tr
                key={rowIndex}
                className={rowIndex < rows.length - 1 ? 'border-b border-slate-700' : ''}
              >
                <td className="bg-slate-800/50 text-white font-medium p-4 border-r border-slate-700">
                  <div>{benefit.name}</div>
                  {benefit.description && (
                    <div className="text-xs text-gray-400 mt-1">{benefit.description}</div>
                  )}
                </td>
                {benefit.contents.map((content, colIndex) => {
                  const isHighlighted =
                    selectedUserLevel && content.user_level === selectedUserLevel;
                  return (
                    <td
                      key={colIndex}
                      className={`p-4 ${
                        colIndex < benefit.contents.length - 1 ? 'border-r border-slate-700' : ''
                      }`}
                      style={{
                        backgroundColor: isHighlighted ? '#06222f' : 'transparent',
                        color: isHighlighted ? '#08f6f7' : '#d1d5db',
                      }}
                    >
                      {renderCellContent(content.value_str, isHighlighted === true)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
