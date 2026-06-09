'use client';

import Image from 'next/image';
import bzb from '@/assets/images/bzb.png';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { clientFetch } from '@/utils/clientFetch';
import QrCodeDisplay from '@/components/common/QrCodeDisplay';
import { usePaymentStatus } from '@/hooks/use-payment-status';
import { IconChevronLeft, IconRefresh } from '@tabler/icons-react';
import { eventManager } from '@/lib/eventManager';

interface Product {
  id: string;
  name: string;
  price: number;
  type?: string;
  benefits: Array<{
    amount: number;
    type: string;
  }>;
}

export default function TopupPage() {
  const router = useRouter();
  const { toast } = useToast();
  // 产品列表状态
  const [products, setProducts] = useState<Product[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [checked, setChecked] = useState(false);
  const [amount, setAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  const paymentCallbacks = useMemo(
    () => ({
      onSuccess: () => {
        // 通知用户信息更新(更新用户余额等信息)
        eventManager.emit('user:update');
      },
      onFailed: () => {
        toast({
          title: '支付失败',
          description: '请重新发起支付',
          variant: 'destructive',
        });
      },
    }),
    [toast]
  );

  const payment = usePaymentStatus(paymentCallbacks);

  // 将handleAmount单独定义，不依赖products
  const setProductAmount = useCallback((index: number, productPrice: number) => {
    setActiveIndex(index);
    setAmount(productPrice / 100);
  }, []);

  // 使用useCallback优化事件处理函数
  const handleAmount = useCallback(
    (index: number) => {
      if (products[index]) {
        setProductAmount(index, products[index].price);
      }
    },
    [products, setProductAmount]
  );

  // 处理支付
  const handlePay = useCallback(async () => {
    if (!checked) {
      toast({
        title: '请先同意充值协议',
        variant: 'destructive',
      });
      return;
    }

    if (products.length === 0 || !products[activeIndex]) {
      toast({
        title: '请选择充值套餐',
        variant: 'destructive',
      });
      return;
    }

    const productId = products[activeIndex].id;
    await payment.handlePayment(productId, 'wechat');
  }, [checked, products, activeIndex, payment, toast]);

  // 刷新二维码
  const refreshQrCode = useCallback(async () => {
    if (!products.length || activeIndex < 0) return;
    const productId = products[activeIndex].id;
    await payment.refreshQrCode(productId);
  }, [products, activeIndex, payment]);

  // 检查登录状态
  useEffect(() => {
    const authToken = Cookies.get('auth_token');
    if (!authToken) {
      router.push('/');
    }
  }, [router]);

  // 加载产品列表 - 简化逻辑，确保loading状态正确更新
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);

        const response = await clientFetch('/y/v1/products', {
          method: 'GET',
          param: { type: 'coin' },
        });

        if (response?.data) {
          // 适配币产品数据至旧UI结构：补充benefits并将price转为分
          const rawList = response.data.products || [];
          const productList = rawList.map((p: any) => ({
            ...p,
            benefits: Array.isArray(p.benefits)
              ? p.benefits
              : [{ amount: p.value ?? 0, type: 'coin' }],
            // 价格单位为分，直接使用p.price，渲染时 /100 显示为元
            price: p.price,
          }));
          setProducts(productList);
          if (productList.length > 0) {
            setActiveIndex(0);
            setAmount(productList[0].price / 100);
          }
        } else {
          throw new Error('获取产品列表失败');
        }
      } catch (error) {
        console.error('获取产品列表失败:', error);
        toast({
          title: '获取产品列表失败',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [toast]);

  return (
    <div className="bg-[#020617] min-h-screen text-white pb-16">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-[#020617] z-10 border-b border-gray-800">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <h1 className="ml-4 text-lg font-medium">BZ币充值</h1>
      </div>

      <div className="mt-16 px-4">
        {loading ? (
          <div className="flex justify-center items-center h-[300px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 mb-6">
            {products.map((item, index) => (
              <div
                key={index}
                className={`relative bg-[#1e293b] cursor-pointer border rounded-xl p-4 hover:border-violet-500 transition-all ${
                  activeIndex === index
                    ? 'border-violet-500 shadow-[0_0_15px_rgba(124,58,237,0.3)]'
                    : 'border-[#334155]'
                }`}
                onClick={() => handleAmount(index)}
              >
                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-center mb-2">
                    {item.type === 'user_level_2' ? (
                      <div className="flex items-center gap-1">
                        <svg
                          className="crown-icon"
                          viewBox="0 0 1024 1024"
                          version="1.1"
                          xmlns="http://www.w3.org/2000/svg"
                          p-id="4359"
                          width="24"
                          height="24"
                        >
                          <path
                            d="M510.955102 831.738776c-23.510204 0-45.453061-9.926531-61.64898-27.167347L138.971429 468.114286c-28.734694-31.346939-29.779592-79.412245-1.567347-111.804082l117.55102-135.314286c15.673469-18.285714 38.661224-28.734694 63.216327-28.734694H705.306122c24.032653 0 47.020408 10.44898 62.693878 28.734694l118.073469 135.314286c28.212245 32.391837 27.689796 80.457143-1.567347 111.804082L572.081633 804.571429c-15.673469 17.240816-38.138776 27.167347-61.126531 27.167347z"
                            fill="#F2CB51"
                            p-id="4360"
                          ></path>
                          <path
                            d="M506.77551 642.612245c-5.22449 0-10.971429-2.089796-15.15102-6.269388l-203.755102-208.979592c-7.836735-8.359184-7.836735-21.420408 0.522449-29.779592 8.359184-7.836735 21.420408-7.836735 29.779592 0.522449l189.12653 193.828572 199.053061-194.351021c8.359184-7.836735 21.420408-7.836735 29.779592 0.522449 7.836735 8.359184 7.836735 21.420408-0.522449 29.779592l-214.204081 208.979592c-4.179592 3.657143-9.404082 5.746939-14.628572 5.746939z"
                            fill="#FFF7E1"
                            p-id="4361"
                          ></path>
                        </svg>
                        <span className="ml-1 text-xl font-semibold text-yellow-400">月度会员</span>
                      </div>
                    ) : (
                      <>
                        <Image src={bzb} width={20} height={20} alt="coin" />
                        <span className="ml-1 text-xl font-semibold">
                          {item.benefits[0].amount}
                          <span className="text-xs ml-1">币</span>
                        </span>
                      </>
                    )}
                  </div>
                  <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-gray-600 to-transparent mb-2"></div>
                  <p className="text-amber-500 text-lg font-medium">¥{item.price / 100}</p>
                </div>

                {activeIndex === index && (
                  <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-violet-600 rounded-full flex items-center justify-center">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M20 6L9 17L4 12"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {!loading && (
          <>
            <div className="mt-6 flex items-center gap-2">
              <Checkbox
                id="terms"
                checked={checked}
                onCheckedChange={value => setChecked(value as boolean)}
                className="border-gray-600"
              />
              <div className="text-sm">
                <Label htmlFor="terms" className="text-gray-300">
                  确认支付即代表同意本平台
                </Label>
                <a
                  href="https://docs.bizyair.cn/terms/terms.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-400 cursor-pointer ml-1"
                >
                  「充值服务协议 - BizyAir 文档」
                </a>
              </div>
            </div>

            <div className="flex items-center justify-between mt-6 p-4 bg-[#1e293b] rounded-xl">
              <div className="flex flex-col">
                <span className="text-xs text-gray-400">实付款</span>
                <span className="tabular-nums text-amber-500 text-2xl font-semibold">
                  ¥ {amount}
                </span>
              </div>
              <button
                className="h-10 px-6 rounded-full text-white bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] disabled:from-[#4c2491] disabled:to-[#4c2491] disabled:opacity-70"
                disabled={!checked || loading || payment.loading || products.length === 0}
                onClick={handlePay}
              >
                {payment.loading ? (
                  <span className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    处理中...
                  </span>
                ) : (
                  '微信支付'
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {/* 微信支付弹窗 */}
      <Dialog
        open={payment.showQrCode}
        onOpenChange={open => {
          if (!open) {
            payment.closePaymentDialog();
          }
        }}
      >
        <DialogContent className="max-w-[600px] bg-[#0f172a] border-[#1e293b]">
          <DialogTitle className="text-xl font-bold mb-4 text-center">微信支付</DialogTitle>
          <div className="flex flex-col items-center">
            {payment.paymentData?.codeUrl && (
              <QrCodeDisplay
                codeUrl={payment.paymentData.codeUrl}
                loading={payment.loading}
                size={600}
              />
            )}
            <p className="text-sm text-center my-3">请使用微信扫一扫，扫描二维码完成支付</p>
            <p className="text-sm text-center text-slate-400">
              二维码有效期: {payment.remainingTime}
            </p>

            {payment.expiryTimestamp <= 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 rounded-md">
                <button
                  onClick={refreshQrCode}
                  className="p-2 rounded-full mb-2 hover:bg-slate-700"
                  disabled={payment.loading}
                >
                  {payment.loading ? (
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
                  ) : (
                    <IconRefresh size={32} stroke={1.5} className="text-white" />
                  )}
                </button>
                <p className="text-white">二维码已过期，点击刷新</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 支付结果弹窗 */}
      <Dialog open={payment.showResult} onOpenChange={payment.setShowResult}>
        <DialogContent className="max-w-[300px] bg-[#0f172a] border-[#1e293b]">
          <DialogTitle className="sr-only">支付结果</DialogTitle>
          <div className="flex flex-col items-center p-6">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M20 6L9 17L4 12"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2 className="text-xl font-bold mb-2">支付成功</h2>
            <p className="text-slate-400">您的BZ币已充值成功</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
