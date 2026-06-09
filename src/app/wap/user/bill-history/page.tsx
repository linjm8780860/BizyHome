'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { formatCoinAmount, getComfyTaskTypeLabel } from '@/lib/utils';
import { IconChevronLeft, IconCalendar, IconClock, IconChevronRight } from '@tabler/icons-react';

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

// 年份选项
const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 3 }, (_, i) => ({
  label: `${currentYear - i}年`,
  value: currentYear - i,
}));

export default function BillHistoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  // 标签状态
  const [activeTab, setActiveTab] = useState<'yearly' | 'recent'>('yearly');

  // 账单层级状态
  const [currentBillLevel, setCurrentBillLevel] = useState<'yearly' | 'monthly' | 'daily'>(
    'yearly'
  );
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedDay, setSelectedDay] = useState('');

  // 选中的年份
  const [selectedYear, setSelectedYear] = useState(currentYear);

  // 数据状态
  const [yearlyBillList, setYearlyBillList] = useState<BillItem[]>([]);
  const [monthlyBillList, setMonthlyBillList] = useState<BillItem[]>([]);
  const [dailyBillList, setDailyBillList] = useState<BillItem[]>([]);
  const [recentBillList, setRecentBillList] = useState<RecentBillItem[]>([]);
  const [loading, setLoading] = useState(false);

  // 总数据量和分页
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;
  const pageCount = Math.ceil(totalCount / pageSize);

  // 检查登录状态
  useEffect(() => {
    const authToken = Cookies.get('auth_token');
    if (!authToken) {
      router.push('/');
      return;
    }
  }, [router]);

  // 获取最近消费数据
  const fetchRecentData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await clientFetch('/y/v1/invoices/recent_cost', {
        method: 'GET',
      });

      if (response?.data?.prompt_results) {
        const fullDataList = response.data.prompt_results;

        // 设置总数量
        setTotalCount(fullDataList.length);

        // 根据当前页码和每页数量计算要显示的数据
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = startIndex + pageSize;

        const paginatedData = fullDataList.slice(startIndex, endIndex);
        setRecentBillList(paginatedData);
      }
    } catch (error) {
      console.error('获取最近消费数据失败:', error);
      toast({
        title: '获取最近消费数据失败',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, toast]);

  // 获取年度账单数据
  const fetchYearlyData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        year: selectedYear.toString(),
      };

      const response = await clientFetch('/y/v1/invoices/year_cost', {
        method: 'GET',
        param: params,
      });

      if (response?.data?.by_time_results) {
        setYearlyBillList(response.data.by_time_results);
        setTotalCount(response.data.by_time_results.length);
      }
    } catch (error) {
      console.error('获取年度账单数据失败:', error);
      toast({
        title: '获取年度账单数据失败',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [selectedYear, toast]);

  // 获取月度账单数据
  const fetchMonthlyData = async (monthParam?: string) => {
    setLoading(true);
    try {
      // 使用传入的月份参数或状态中的月份
      const month = monthParam || selectedMonth;

      if (!month) {
        throw new Error('月份参数不能为空');
      }

      const params = { month };
      const response = await clientFetch('/y/v1/invoices/month_cost', {
        method: 'GET',
        param: params,
      });

      if (response?.data?.by_time_results) {
        setMonthlyBillList(response.data.by_time_results);
        setTotalCount(response.data.by_time_results.length);
      }
    } catch (error) {
      console.error('获取月度账单数据失败:', error);
      toast({
        title: '获取月度账单数据失败',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // 获取日度账单数据
  const fetchDailyData = async (dayParam?: string) => {
    setLoading(true);
    try {
      // 使用传入的日期参数或状态中的日期
      const day = dayParam || selectedDay;

      if (!day) {
        throw new Error('日期参数不能为空');
      }

      const params = { day };
      const response = await clientFetch('/y/v1/invoices/day_cost', {
        method: 'GET',
        param: params,
      });

      if (response?.data?.by_time_results) {
        setDailyBillList(response.data?.by_time_results);
        setTotalCount(response.data?.by_time_results?.length);
      }
    } catch (error) {
      console.error('获取日度账单数据失败:', error);
      toast({
        title: '获取日度账单数据失败',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // 根据当前视图级别获取数据
  const fetchData = () => {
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
  };

  // 处理标签切换
  const handleTabChange = (tab: 'yearly' | 'recent') => {
    setActiveTab(tab);
    setCurrentPage(1);
    if (tab === 'yearly') {
      setCurrentBillLevel('yearly');
      fetchYearlyData();
    } else {
      fetchRecentData();
    }
  };

  // 处理年份变更
  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const year = Number(e.target.value);
    setSelectedYear(year);
    fetchYearlyData();
  };

  // 处理分页变更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (activeTab === 'yearly') {
      fetchData();
    } else {
      fetchRecentData();
    }
  };

  // 计算总金额
  const calculateTotal = (item: any) => {
    return (item.charge_amount || 0) + (item.gift_amount || 0);
  };

  // 格式化时间显示
  const formatTime = (time: string) => {
    if (!time) return '';

    // 处理年度账单中的时间格式 (YYYY-MM)
    if (time.match(/^\d{4}-\d{2}$/)) {
      const [month] = time.split('-');
      return `${month}月`;
    }

    // 处理月度账单中的时间格式 (YYYY-MM-DD)
    if (time.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [day] = time.split('-');
      return `${day}日`;
    }

    // 处理日度账单中的时间格式 (YYYY-MM-DD HH:MM)
    if (time.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)) {
      const parts = time.split(' ');
      return parts[1];
    }

    // 处理最近消费中的时间格式 (YYYY-MM-DD HH:MM:SS)
    if (time.includes(' ')) {
      const [date] = time.split(' ');
      return date;
    }

    return time;
  };

  // 返回到年度视图
  const backToYearly = () => {
    setCurrentBillLevel('yearly');
    fetchYearlyData();
  };

  // 返回到月度视图
  const backToMonthly = () => {
    setCurrentBillLevel('monthly');
    fetchMonthlyData();
  };

  // 下钻到月度视图
  const drillDownToMonthly = (monthData: string) => {
    setSelectedMonth(monthData);
    setCurrentBillLevel('monthly');
    fetchMonthlyData(monthData);
  };

  // 下钻到日度视图
  const drillDownToDaily = (dayData: string) => {
    setSelectedDay(dayData);
    setCurrentBillLevel('daily');
    fetchDailyData(dayData);
  };

  // 渲染面包屑导航
  const renderBreadcrumb = () => {
    if (activeTab !== 'yearly') return null;

    return (
      <div className="flex items-center text-sm mb-4 py-2 px-2 bg-[#0f172a] rounded-lg">
        <span
          className={`cursor-pointer ${currentBillLevel === 'yearly' ? 'text-violet-400' : 'text-gray-300 hover:text-white'}`}
          onClick={() => backToYearly()}
        >
          {selectedYear}年账单
        </span>

        {(currentBillLevel === 'monthly' || currentBillLevel === 'daily') && (
          <>
            <span className="mx-1 text-gray-500">/</span>
            <span
              className={`cursor-pointer ${currentBillLevel === 'monthly' ? 'text-violet-400' : 'text-gray-300 hover:text-white'}`}
              onClick={() => {
                if (currentBillLevel === 'daily') {
                  backToMonthly();
                }
              }}
            >
              {selectedMonth.split('-')[1]}月
            </span>
          </>
        )}

        {currentBillLevel === 'daily' && (
          <>
            <span className="mx-1 text-gray-500">/</span>
            <span className="text-violet-400">{selectedDay.split('-')[2]}日</span>
          </>
        )}
      </div>
    );
  };

  // 处理表格行点击事件
  const handleRowClick = (item: any) => {
    if (currentBillLevel === 'yearly') {
      drillDownToMonthly(item.time);
    } else if (currentBillLevel === 'monthly') {
      drillDownToDaily(item.time);
    }
  };

  // 初始化时获取账单数据
  useEffect(() => {
    if (activeTab === 'yearly') {
      fetchYearlyData();
    } else {
      fetchRecentData();
    }
  }, [activeTab, fetchRecentData, fetchYearlyData]);

  return (
    <div className="bg-[#020617] min-h-screen text-white pb-16">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-[#020617] z-10 border-b border-gray-800">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <h1 className="ml-4 text-lg font-medium">消费账单</h1>
      </div>

      <div className="mt-16 px-4">
        {/* 标签切换 */}
        <div className="bg-[#1e293b] rounded-lg flex mb-4">
          <button
            className={`flex-1 py-2.5 text-center text-sm rounded-lg ${activeTab === 'yearly' ? 'bg-[#334155] text-white' : 'text-gray-400'}`}
            onClick={() => handleTabChange('yearly')}
          >
            年度账单
          </button>
          <button
            className={`flex-1 py-2.5 text-center text-sm rounded-lg ${activeTab === 'recent' ? 'bg-[#334155] text-white' : 'text-gray-400'}`}
            onClick={() => handleTabChange('recent')}
          >
            最近消费
          </button>
        </div>

        {/* 年度选择器 - 仅在年度账单视图和年度层级中显示 */}
        {activeTab === 'yearly' && currentBillLevel === 'yearly' && (
          <div className="mb-4">
            <div className="relative">
              <select
                className="w-full appearance-none bg-[#1e293b] border border-[#334155] rounded-lg pl-4 pr-10 py-2.5 text-sm focus:outline-none"
                value={selectedYear}
                onChange={handleYearChange}
              >
                {yearOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                <IconCalendar size={16} className="text-gray-400" />
              </div>
            </div>
          </div>
        )}

        {/* 面包屑导航 */}
        {renderBreadcrumb()}

        {/* 账单列表 */}
        {loading ? (
          <div className="flex justify-center items-center h-[300px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        ) : activeTab === 'yearly' ? (
          <>
            {currentBillLevel === 'yearly' && (
              // 年度账单列表
              <div className="space-y-4">
                {yearlyBillList.length > 0 ? (
                  yearlyBillList.map((item, index) => (
                    <div
                      key={index}
                      className="bg-[#0f172a] rounded-lg p-4 border border-[#1e293b] relative"
                      onClick={() => handleRowClick(item)}
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center text-sm">
                          <IconCalendar size={16} className="mr-2 text-gray-400" />
                          <span>{formatTime(item.time)}</span>
                        </div>
                        <span className="text-lg font-medium text-amber-500">
                          {formatCoinAmount(calculateTotal(item))} 币
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="bg-[#1e293b] rounded-md p-2.5">
                          <div className="text-gray-400 mb-1">充值金币</div>
                          <div className="text-amber-500 font-medium">
                            {formatCoinAmount(item.charge_amount)}
                          </div>
                        </div>
                        <div className="bg-[#1e293b] rounded-md p-2.5">
                          <div className="text-gray-400 mb-1">赠送银币</div>
                          <div className="text-amber-500 font-medium">
                            {formatCoinAmount(item.gift_amount)}
                          </div>
                        </div>
                      </div>

                      <div className="absolute right-6 pt-4 top-1/2 -translate-y-1/2">
                        <IconChevronRight size={18} className="text-gray-500" />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
                    <IconCalendar size={48} stroke={1} />
                    <p className="mt-4">暂无账单记录</p>
                  </div>
                )}
              </div>
            )}

            {currentBillLevel === 'monthly' && (
              // 月度账单列表
              <div className="space-y-4">
                {monthlyBillList.length > 0 ? (
                  monthlyBillList.map((item, index) => (
                    <div
                      key={index}
                      className="bg-[#0f172a] rounded-lg p-4 border border-[#1e293b] relative"
                      onClick={() => handleRowClick(item)}
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center text-sm">
                          <IconCalendar size={16} className="mr-2 text-gray-400" />
                          <span>{formatTime(item.time)}</span>
                        </div>
                        <span className="text-lg font-medium text-amber-500">
                          {formatCoinAmount(calculateTotal(item))} 币
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="bg-[#1e293b] rounded-md p-2.5">
                          <div className="text-gray-400 mb-1">充值金币</div>
                          <div className="text-amber-500 font-medium">
                            {formatCoinAmount(item.charge_amount)}
                          </div>
                        </div>
                        <div className="bg-[#1e293b] rounded-md p-2.5">
                          <div className="text-gray-400 mb-1">赠送银币</div>
                          <div className="text-amber-500 font-medium">
                            {formatCoinAmount(item.gift_amount)}
                          </div>
                        </div>
                      </div>

                      <div className="absolute right-6 pt-4  top-1/2 -translate-y-1/2">
                        <IconChevronRight size={18} className="text-gray-500" />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
                    <IconCalendar size={48} stroke={1} />
                    <p className="mt-4">该月暂无账单记录</p>
                  </div>
                )}
              </div>
            )}

            {currentBillLevel === 'daily' && (
              // 日度账单列表
              <div className="space-y-4">
                {dailyBillList.length > 0 ? (
                  dailyBillList.map((item, index) => (
                    <div
                      key={index}
                      className="bg-[#0f172a] rounded-lg p-4 border border-[#1e293b]"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center text-sm">
                          <IconClock size={16} className="mr-2 text-gray-400" />
                          <span>{formatTime(item.time)}</span>
                        </div>
                        <span className="text-lg font-medium text-amber-500">
                          {formatCoinAmount(calculateTotal(item))} 币
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="bg-[#1e293b] rounded-md p-2.5">
                          <div className="text-gray-400 mb-1">充值金币</div>
                          <div className="text-amber-500 font-medium">
                            {formatCoinAmount(item.charge_amount)}
                          </div>
                        </div>
                        <div className="bg-[#1e293b] rounded-md p-2.5">
                          <div className="text-gray-400 mb-1">赠送银币</div>
                          <div className="text-amber-500 font-medium">
                            {formatCoinAmount(item.gift_amount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
                    <IconClock size={48} stroke={1} />
                    <p className="mt-4">当日暂无账单记录</p>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          // 最近消费列表
          <div className="space-y-4">
            {recentBillList.length > 0 ? (
              recentBillList.map((item, index) => (
                <div key={index} className="bg-[#0f172a] rounded-lg p-4 border border-[#1e293b]">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center text-sm">
                      <IconClock size={16} className="mr-2 text-gray-400" />
                      <span>{item.time ? item.time.split(' ')[1] : '_'}</span>
                    </div>
                    <span className="text-lg font-medium text-amber-500">
                      {formatCoinAmount(calculateTotal(item))} 币
                    </span>
                  </div>

                  <div className="text-sm">
                    <div className="flex flex-col space-y-2 mb-3">
                      <div>
                        <span className="text-gray-400">Task ID:</span> &nbsp;
                        <span className="text-gray-300">{item.comfy_task_id || '_'}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">类型:</span>
                        <span className="inline-block px-2 py-0.5 rounded text-xs bg-[#2a3349] text-gray-300">
                          {getComfyTaskTypeLabel(item.comfy_task_type)}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#1e293b] rounded-md p-2.5">
                        <div className="text-gray-400 mb-1">充值金币</div>
                        <div className="text-amber-500 font-medium">
                          {formatCoinAmount(item.charge_amount)}
                        </div>
                      </div>
                      <div className="bg-[#1e293b] rounded-md p-2.5">
                        <div className="text-gray-400 mb-1">赠送银币</div>
                        <div className="text-amber-500 font-medium">
                          {formatCoinAmount(item.gift_amount)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
                <IconClock size={48} stroke={1} />
                <p className="mt-4">暂无消费记录</p>
              </div>
            )}
          </div>
        )}

        {/* 分页 */}
        {pageCount > 1 && (
          <div className="flex justify-center mt-6">
            <div className="flex space-x-2">
              {Array.from({ length: pageCount }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => handlePageChange(i + 1)}
                  className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
                    currentPage === i + 1
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#1e293b] hover:bg-[#334155]'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 账单说明 */}
        {/* <div className="mt-6 px-1">
          <h3 className="text-lg font-medium mb-3">账单说明</h3>
          <ul className="text-sm text-gray-400 space-y-2">
 
            <li>• 点击月份卡片可查看该月每日消费记录。</li>
            <li>• 点击日期卡片可查看当日每小时消费记录。</li>
          </ul>
        </div> */}
      </div>
    </div>
  );
}
