'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCoinAmount, getComfyTaskTypeLabel } from '@/lib/utils';

interface BillItem {
  time: string;
  charge_amount: number;
  gift_amount: number;
}

interface RecentBillItem {
  prompt_id: string;
  charge_amount: number;
  gift_amount: number;
  time?: string;
  comfy_task_id?: string;
  comfy_task_name?: string;
  comfy_task_type?: string;
}

// 年份选项 - 从2025年开始
const currentYear = new Date().getFullYear();
const startYear = 2025;
const yearCount = Math.max(1, currentYear - startYear + 1);
const yearOptions = Array.from({ length: yearCount }, (_, i) => ({
  label: `${currentYear - i}年`,
  value: currentYear - i,
}));

export default function BillsPage() {
  // 标签状态
  const [activeTab, setActiveTab] = useState<'yearly' | 'recent'>('yearly');

  // 账单层级状态
  const [currentBillLevel, setCurrentBillLevel] = useState<'yearly' | 'monthly' | 'daily'>(
    'yearly'
  );
  const [selectedMonth, setSelectedMonth] = useState(''); // 显示用格式化数据
  const [selectedDay, setSelectedDay] = useState(''); // 显示用格式化数据
  const [rawMonth, setRawMonth] = useState(''); // API调用用原始数据
  const [rawDay, setRawDay] = useState(''); // API调用用原始数据

  // 选中的年份
  const [selectedYear, setSelectedYear] = useState(currentYear);

  // 查询参数
  const [apiKey, setApiKey] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // 数据状态
  const [yearlyBillList, setYearlyBillList] = useState<BillItem[]>([]);
  const [monthlyBillList, setMonthlyBillList] = useState<BillItem[]>([]);
  const [dailyBillList, setDailyBillList] = useState<BillItem[]>([]);
  const [recentBillList, setRecentBillList] = useState<RecentBillItem[]>([]);
  const [fullRecentBillList, setFullRecentBillList] = useState<RecentBillItem[]>([]);
  const [fullYearlyBillList, setFullYearlyBillList] = useState<BillItem[]>([]);
  const [fullMonthlyBillList, setFullMonthlyBillList] = useState<BillItem[]>([]);
  const [fullDailyBillList, setFullDailyBillList] = useState<BillItem[]>([]);

  // 总数据量和分页
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;
  const pageCount = Math.ceil(totalCount / pageSize);

  // 加载状态
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // 获取最近消费数据
  const fetchRecentData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, any> = {};
      if (apiKey) {
        params.apiKey = apiKey;
      }
      const data = await clientFetch('/y/v1/invoices/recent_cost', {
        method: 'GET',
        param: params,
      });

      const list = data.data?.prompt_results || [];

      // 更健壮的总数获取
      const apiTotal =
        typeof data.data?.total === 'number'
          ? data.data.total
          : String(data.data?.total).match(/^\d+$/)
            ? Number(data.data.total)
            : list?.length || 0;

      setTotalCount(apiTotal);
      setFullRecentBillList(list);

      // 默认显示第一页
      setCurrentPage(1);
      setRecentBillList(list.slice(0, pageSize));
    } catch (err) {
      console.error('获取最近消费数据失败:', err);
      setError(err instanceof Error ? err : new Error('获取数据失败'));
      setRecentBillList([]);
      setFullRecentBillList([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [apiKey, pageSize]);

  // 获取年度账单数据
  const fetchYearlyData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, any> = {
        year: selectedYear.toString(),
      };
      if (apiKey) {
        params.api_key = apiKey;
      }
      const response = await clientFetch('/y/v1/invoices/year_cost', {
        method: 'GET',
        param: params,
      });

      const yearData = response.data?.by_time_results || [];
      setFullYearlyBillList(yearData);
      setYearlyBillList(yearData.slice(0, pageSize));
      setTotalCount(yearData?.length || 0);
      setCurrentPage(1);
    } catch (err) {
      console.error('获取年度账单数据失败:', err);
      setError(err instanceof Error ? err : new Error('获取数据失败'));
      setYearlyBillList([]);
      setFullYearlyBillList([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [apiKey, selectedYear, pageSize]);

  // 获取月度账单数据
  const fetchMonthlyData = useCallback(
    async (monthParam?: string, skipLoadingState = false) => {
      try {
        if (!skipLoadingState) {
          setLoading(true);
        }
        setError(null);
        const month = monthParam || rawMonth;

        if (!month) {
          throw new Error('月份参数不能为空');
        }

        const params: Record<string, any> = { month };

        if (apiKey) {
          params.api_key = apiKey;
        }

        const response = await clientFetch('/y/v1/invoices/month_cost', {
          method: 'GET',
          param: params,
        });
        const monthData = response.data?.by_time_results || [];
        setFullMonthlyBillList(monthData);
        setMonthlyBillList(monthData.slice(0, pageSize));
        setTotalCount(monthData?.length || 0);
        setCurrentPage(1);
      } catch (err) {
        console.error('获取月度账单数据失败:', err);
        setError(err instanceof Error ? err : new Error('获取数据失败'));
        setMonthlyBillList([]);
        setFullMonthlyBillList([]);
        setTotalCount(0);
      } finally {
        if (!skipLoadingState) {
          setLoading(false);
        }
      }
    },
    [apiKey, rawMonth, pageSize]
  );

  // 获取日度账单数据
  const fetchDailyData = useCallback(
    async (dayParam?: string, skipLoadingState = false) => {
      try {
        if (!skipLoadingState) {
          setLoading(true);
        }
        setError(null);
        const date = dayParam || rawDay;

        if (!date) {
          throw new Error('日期参数不能为空');
        }
        const params: Record<string, any> = { date };
        if (apiKey) {
          params.apiKey = apiKey;
        }
        const response = await clientFetch('/y/v1/invoices/day_cost', {
          method: 'GET',
          param: params,
        });
        const dayData = response.data?.by_time_results || [];
        setFullDailyBillList(dayData);
        setDailyBillList(dayData.slice(0, pageSize));
        setTotalCount(dayData?.length || 0);
        setCurrentPage(1);
      } catch (err) {
        console.error('获取日度账单数据失败:', err);
        setError(err instanceof Error ? err : new Error('获取数据失败'));
        setDailyBillList([]);
        setFullDailyBillList([]);
        setTotalCount(0);
      } finally {
        if (!skipLoadingState) {
          setLoading(false);
        }
      }
    },
    [apiKey, rawDay, pageSize]
  );

  // 根据当前视图级别获取数据
  const fetchData = useCallback(() => {
    switch (currentBillLevel) {
      case 'yearly':
        fetchYearlyData();
        break;
      case 'monthly':
        fetchMonthlyData();
        break;
      case 'daily':
        fetchDailyData();
        break;
      default:
        fetchYearlyData();
    }
  }, [currentBillLevel, fetchYearlyData, fetchMonthlyData, fetchDailyData]);

  // 处理标签切换
  const handleTabChange = (tab: 'yearly' | 'recent') => {
    setActiveTab(tab);
    setCurrentPage(1);
    // 切换标签时会自动通过 useEffect 触发数据拉取
  };

  // 处理年份变更
  const handleYearChange = (value: string) => {
    const year = Number(value);
    setSelectedYear(year);
    // 年份变更会自动通过 useEffect 触发数据拉取
  };

  // API Key搜索
  const handleApiKeySearch = () => {
    if (apiKey) {
      setCurrentPage(1);
      if (activeTab === 'yearly') {
        fetchData();
      } else {
        fetchRecentData();
      }
      setShowApiKeyInput(false);
    }
  };

  // 处理分页变更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);

    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    if (activeTab === 'recent') {
      setRecentBillList(fullRecentBillList.slice(startIndex, endIndex));
    } else {
      // 为年度/月度/日度账单也增加前端分页支持（如果数据量大）
      if (currentBillLevel === 'yearly')
        setYearlyBillList(fullYearlyBillList.slice(startIndex, endIndex));
      else if (currentBillLevel === 'monthly')
        setMonthlyBillList(fullMonthlyBillList.slice(startIndex, endIndex));
      else if (currentBillLevel === 'daily')
        setDailyBillList(fullDailyBillList.slice(startIndex, endIndex));
    }
  };

  // 格式化月份显示：将 "01" 或 "01月" 转换为 "1月"
  const formatMonthDisplay = (monthData: string): string => {
    // 移除可能存在的年份前缀（例如 "2025-01" -> "01"）
    const monthPart = monthData.includes('-') ? monthData.split('-').pop() || monthData : monthData;
    // 移除已有的"月"字，然后去掉前导0
    const monthNumber = parseInt(monthPart.replace('月', ''), 10);
    return `${monthNumber}月`;
  };

  // 格式化日期显示：将 "01" 或 "01日" 转换为 "1日"
  const formatDayDisplay = (dayData: string): string => {
    // 移除可能存在的年月前缀（例如 "2025-01-01" -> "01"）
    const dayPart = dayData.includes('-') ? dayData.split('-').pop() || dayData : dayData;
    // 移除已有的"日"字，然后去掉前导0
    const dayNumber = parseInt(dayPart.replace('日', ''), 10);
    return `${dayNumber}日`;
  };

  // 下钻到月度视图
  const drillDownToMonthly = async (monthData: string) => {
    const formattedMonth = formatMonthDisplay(monthData);
    setRawMonth(monthData); // 保存原始数据用于API调用
    setSelectedMonth(formattedMonth); // 保存格式化数据用于显示
    setCurrentBillLevel('monthly');

    await fetchMonthlyData(monthData, true);
  };

  // 下钻到日度视图
  const drillDownToDaily = async (dayData: string) => {
    const formattedDay = formatDayDisplay(dayData);
    setRawDay(dayData); // 保存原始数据用于API调用
    setSelectedDay(formattedDay); // 保存格式化数据用于显示
    setCurrentBillLevel('daily');
    await fetchDailyData(dayData, true);
  };

  // 初始化和状态变化时拉取数据
  useEffect(() => {
    if (activeTab === 'yearly') {
      if (currentBillLevel === 'yearly') {
        fetchYearlyData();
      } else if (currentBillLevel === 'monthly') {
        fetchMonthlyData();
      } else if (currentBillLevel === 'daily') {
        fetchDailyData();
      }
    } else {
      fetchRecentData();
    }
  }, [
    activeTab,
    selectedYear,
    currentBillLevel,
    fetchYearlyData,
    fetchMonthlyData,
    fetchDailyData,
    fetchRecentData,
  ]);

  // 计算总金额
  const calculateTotal = (item: any) => {
    return (item.charge_amount || 0) + (item.gift_amount || 0);
  };

  return (
    <div className="flex flex-col h-full bg-[#020617] p-5 overflow-hidden">
      <div className="bg-[#020617] rounded-xl border border-slate-800 flex flex-col h-full overflow-hidden">
        {/* 顶部标题和 Tab */}
        <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">消费账单</h2>

          <div className="flex items-center space-x-4">
            <div className="bg-[#020617] p-1 rounded-lg flex border border-slate-800">
              <button
                className={`px-6 py-2 text-sm font-medium rounded-md transition-all ${
                  activeTab === 'yearly'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => handleTabChange('yearly')}
              >
                年度账单
              </button>
              <button
                className={`px-6 py-2 text-sm font-medium rounded-md transition-all ${
                  activeTab === 'recent'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => handleTabChange('recent')}
              >
                最近消费
              </button>
            </div>
          </div>
        </div>
        {/* 工具栏 - shrink-0 */}
        <div className="px-6 py-3 border-b border-slate-800 shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              {activeTab === 'yearly' && (
                <div className="flex items-center text-sm space-x-2">
                  <button
                    className={`px-3 py-1 rounded-md transition-all border ${
                      currentBillLevel === 'yearly'
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-800/50 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-white'
                    }`}
                    onClick={() => setCurrentBillLevel('yearly')}
                  >
                    {selectedYear}年
                  </button>
                  {(currentBillLevel === 'monthly' || currentBillLevel === 'daily') && (
                    <>
                      <span className="text-slate-600">/</span>
                      <button
                        className={`px-3 py-1 rounded-md transition-all border ${
                          currentBillLevel === 'monthly'
                            ? 'bg-violet-600 text-white border-violet-600'
                            : 'bg-slate-800/50 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-white'
                        }`}
                        onClick={() => setCurrentBillLevel('monthly')}
                      >
                        {selectedMonth}
                      </button>
                    </>
                  )}
                  {currentBillLevel === 'daily' && (
                    <>
                      <span className="text-slate-600">/</span>
                      <button className="px-3 py-1 rounded-md bg-violet-600 text-white border border-violet-600">
                        {selectedDay}
                      </button>
                    </>
                  )}
                </div>
              )}
              {activeTab === 'recent' && (
                <span className="text-slate-400 text-sm">最近30分钟的费用明细</span>
              )}
            </div>

            <div className="flex items-center space-x-3">
              {activeTab === 'yearly' && currentBillLevel === 'yearly' && (
                <div className="w-[120px]">
                  <Select value={selectedYear.toString()} onValueChange={handleYearChange}>
                    <SelectTrigger className="w-full bg-[#020617] border-slate-700 text-white focus:ring-violet-500">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1e293b] border-slate-700 text-white">
                      {yearOptions.map(option => (
                        <SelectItem key={option.value} value={option.value.toString()}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <button
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm transition-all ${
                  showApiKeyInput
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#020617] border border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
                onClick={() => setShowApiKeyInput(!showApiKeyInput)}
              >
                <svg width="16" height="14" viewBox="0 0 16 14" fill="none">
                  <path
                    d="M14.6666 1H1.33325L6.66658 7.30667V11.6667L9.33325 13V7.30667L14.6666 1Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>选择API Key</span>
              </button>
            </div>
          </div>

          {showApiKeyInput && (
            <div className="mt-4 flex animate-in slide-in-from-top-2 duration-200">
              <input
                type="text"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="输入 API Key"
                className="flex-1 bg-[#020617] border border-slate-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-violet-500 mr-3"
              />
              <button
                className="bg-violet-600 hover:bg-violet-700 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
                onClick={handleApiKeySearch}
              >
                搜索
              </button>
            </div>
          )}
        </div>

        {/* 表格区域 - flex-1 overflow-hidden */}
        <div className="px-6 py-4 flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto min-h-0 scrollbar-custom rounded-lg border border-slate-800">
            <table className="w-full caption-bottom text-sm border-collapse table-fixed">
              <TableHeader className="bg-[#1e293b] sticky top-0 z-10">
                <TableRow className="border-b border-slate-800 bg-[#1e293b]">
                  <TableHead className="text-slate-400 h-10 whitespace-nowrap">
                    {activeTab === 'yearly' ? '时间周期' : '支付时间'}
                  </TableHead>
                  {activeTab === 'recent' && (
                    <TableHead className="text-slate-400 h-10 whitespace-nowrap">
                      任务ID/类型
                    </TableHead>
                  )}
                  <TableHead className="text-slate-400 h-10 whitespace-nowrap">
                    消费总额 (BZ币)
                  </TableHead>
                  <TableHead className="text-slate-400 h-10 whitespace-nowrap">金币抵扣</TableHead>
                  <TableHead className="text-slate-400 h-10 whitespace-nowrap">银币抵扣</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={activeTab === 'recent' ? 5 : 4}
                      className="text-center py-20"
                    >
                      <div className="flex justify-center items-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-500"></div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell
                      colSpan={activeTab === 'recent' ? 5 : 4}
                      className="text-center py-20 text-red-400"
                    >
                      加载错误: {error.message}
                    </TableCell>
                  </TableRow>
                ) : activeTab === 'yearly' ? (
                  (currentBillLevel === 'yearly'
                    ? yearlyBillList
                    : currentBillLevel === 'monthly'
                      ? monthlyBillList
                      : dailyBillList
                  ).length > 0 ? (
                    (currentBillLevel === 'yearly'
                      ? yearlyBillList
                      : currentBillLevel === 'monthly'
                        ? monthlyBillList
                        : dailyBillList
                    ).map(item => (
                      <TableRow
                        key={item.time}
                        className={`border-b border-slate-800 hover:bg-slate-800/50 transition-colors ${currentBillLevel !== 'daily' ? 'cursor-pointer' : ''}`}
                        onClick={() => {
                          if (currentBillLevel === 'yearly') drillDownToMonthly(item.time);
                          else if (currentBillLevel === 'monthly') drillDownToDaily(item.time);
                        }}
                      >
                        <TableCell className="py-4 text-white font-medium">{item.time}</TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center text-white">
                            <img
                              src="https://storage.bizyair.cn/web/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp"
                              alt="BZ"
                              className="w-4 h-4 mr-2"
                            />
                            {formatCoinAmount(calculateTotal(item))}
                          </div>
                        </TableCell>
                        <TableCell className="py-4 text-slate-300">
                          {formatCoinAmount(item.charge_amount)}
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex justify-between items-center text-slate-300">
                            <span>{formatCoinAmount(item.gift_amount)}</span>
                            {currentBillLevel !== 'daily' && (
                              <svg
                                className="w-4 h-4 text-slate-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M9 5l7 7-7 7"
                                />
                              </svg>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-20 text-slate-500">
                        暂无消费明细
                      </TableCell>
                    </TableRow>
                  )
                ) : recentBillList.length > 0 ? (
                  recentBillList.map(item => (
                    <TableRow
                      key={item.prompt_id}
                      className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors"
                    >
                      <TableCell className="py-4 text-white">
                        {item.time ? item.time.split(' ')[1] : '_'}
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex flex-col">
                          <span className="text-slate-300 text-sm font-mono">
                            {item.comfy_task_id || '_'}
                          </span>
                          <span className="text-xs text-slate-500 mt-1">
                            {getComfyTaskTypeLabel(item.comfy_task_type)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex items-center text-white">
                          <img
                            src="https://storage.bizyair.cn/web/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp"
                            alt="BZ"
                            className="w-4 h-4 mr-2"
                          />
                          {formatCoinAmount(calculateTotal(item))}
                        </div>
                      </TableCell>
                      <TableCell className="py-4 text-slate-300">
                        {formatCoinAmount(item.charge_amount)}
                      </TableCell>
                      <TableCell className="py-4 text-slate-300">
                        {formatCoinAmount(item.gift_amount)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20 text-slate-500">
                      暂无最近消费明细
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </table>
          </div>

          {/* 分页按钮 */}
          <div className="flex items-center justify-center h-16 shrink-0">
            {pageCount > 1 && (
              <div className="flex items-center space-x-6">
                <button
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <span className="text-white text-lg font-medium">
                  {currentPage} / {pageCount}
                </span>
                <button
                  onClick={() => handlePageChange(Math.min(pageCount, currentPage + 1))}
                  disabled={currentPage === pageCount}
                  className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
