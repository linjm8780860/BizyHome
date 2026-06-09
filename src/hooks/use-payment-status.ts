import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from '@/hooks/use-toast';
import { clientFetch } from '@/utils/clientFetch';

export type PaymentStatus = 'not_pay' | 'pending' | 'paid' | 'success' | 'failed' | 'closed';

interface PaymentData {
  orderNo: string;
  codeUrl: string;
  expireAt: string;
}

interface UsePaymentStatusProps {
  onSuccess?: () => void;
  onFailed?: () => void;
  checkInterval?: number;
}

/**
 * 用于处理支付状态的轮询检查
 */
export function usePaymentStatus({
  onSuccess,
  onFailed,
  checkInterval = 1500,
  autoResume = false,
}: UsePaymentStatusProps & { autoResume?: boolean } = {}) {
  // 状态
  const [loading, setLoading] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [status, setStatus] = useState<PaymentStatus>('not_pay');
  const [showQrCode, setShowQrCode] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [remainingTime, setRemainingTime] = useState('');
  const [expiryTimestamp, setExpiryTimestamp] = useState(0);
  const [isPolling, setIsPolling] = useState(false);

  const statusTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const orderNoRef = useRef<string>('');
  const optionsRef = useRef<{ skipSuccessDialog?: boolean }>({});
  const checkCountRef = useRef<number>(0);
  // 清理所有定时器和本地存储
  const cleanup = useCallback(() => {
    // 清理状态检查定时器
    if (statusTimerRef.current) {
      console.log('清理状态检查定时器');
      clearInterval(statusTimerRef.current);
      statusTimerRef.current = null;
    }

    // 清理倒计时定时器
    if (countdownTimerRef.current) {
      console.log('清理倒计时定时器');
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }

    // 清理本地存储
    localStorage.removeItem('order_no');
    localStorage.removeItem('code_url');
    localStorage.removeItem('expire_at');

    // 停止轮询
    setIsPolling(false);
  }, []);

  // 组件卸载时清理资源
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // 检查订单状态函数
  const fetchOrderStatus = useCallback(async () => {
    const orderNo = orderNoRef.current;
    if (!orderNo) {
      console.log('没有订单号，无法检查状态');
      return null;
    }

    try {
      // 使用ref而不是state来跟踪检查次数，避免触发重渲染
      checkCountRef.current += 1;

      const res = await clientFetch(`/y/v1/pay/orders/${orderNo}`);
      console.log('订单状态响应:', res.data.status);

      if (res.data) {
        return res.data;
      } else {
        console.log('订单状态查询返回数据不完整或异常:', res.data);
        return null;
      }
    } catch (error) {
      console.error('检查订单状态失败:', error);
      return null;
    }
  }, []);

  // 启动订单状态检查
  const handleStartStatusCheck = useCallback(
    (orderNo: string = '', options?: { skipSuccessDialog?: boolean }) => {
      if (isPolling && (!orderNo || orderNoRef.current === orderNo)) {
        return;
      }
      // 重置检查次数
      checkCountRef.current = 0;

      if (orderNo) {
        orderNoRef.current = orderNo;
      }

      if (options) {
        optionsRef.current = options;
      } else {
        optionsRef.current = {};
      }

      // 清理可能存在的旧定时器
      if (statusTimerRef.current) {
        clearInterval(statusTimerRef.current);
        statusTimerRef.current = null;
      }

      console.log(`开始轮询检查支付状态，间隔: ${checkInterval}ms`);

      // 设置轮询状态
      setIsPolling(true);

      // 立即执行一次检查
      fetchOrderStatus()
        .then(data => {
          if (!data) {
            cleanup();
            return;
          }

          const currentStatus = data.status;
          setStatus(currentStatus);
          console.log(`订单 ${orderNoRef.current} 当前状态:`, currentStatus);

          // 支付成功
          if (currentStatus === 'success') {
            console.log('支付成功! 订单号:', orderNoRef.current);

            // 清理轮询和本地存储
            cleanup();

            // 显示支付成功
            setShowQrCode(false);
            setShowResult(true);

            // 支付成功3秒后关闭结果弹窗
            setTimeout(() => {
              setShowResult(false);
              if (onSuccess) {
                onSuccess();
              }
            }, 3000);
          }
          // 订单已关闭或失败
          else if (currentStatus === 'closed' || currentStatus === 'failed') {
            console.log('订单已关闭或支付失败');

            // 清理轮询和本地存储
            cleanup();

            toast({
              title: '支付已取消或失败',
              description: '请重新发起支付',
              variant: 'destructive',
            });

            if (onFailed) {
              onFailed();
            }
          }
          // 其他状态继续轮询
          else {
            // 设置定时器继续轮询
            statusTimerRef.current = window.setInterval(async () => {
              const data = await fetchOrderStatus();
              if (!data) {
                cleanup();
                return;
              }

              const currentStatus = data.status;
              setStatus(currentStatus);
              console.log(`订单 ${orderNoRef.current} 当前状态:`, currentStatus);

              // 支付成功
              if (currentStatus === 'success') {
                console.log('支付成功! 订单号:', orderNoRef.current);

                // 清理轮询和本地存储
                cleanup();

                // 显示支付成功
                setShowQrCode(false);
                setShowResult(true);

                // 支付成功3秒后关闭结果弹窗
                setTimeout(() => {
                  setShowResult(false);
                  if (onSuccess) {
                    onSuccess();
                  }
                }, 3000);
              }
              // 订单已关闭或失败
              else if (currentStatus === 'closed' || currentStatus === 'failed') {
                console.log('订单已关闭或支付失败');

                // 清理轮询和本地存储
                cleanup();

                toast({
                  title: '支付已取消或失败',
                  description: '请重新发起支付',
                  variant: 'destructive',
                });

                if (onFailed) {
                  onFailed();
                }
              }
            }, checkInterval);
          }
        })
        .catch(error => {
          console.error('检查订单状态出错:', error);
          cleanup();
          toast({
            title: '检查订单状态失败',
            description: '请稍后再试',
            variant: 'destructive',
          });
        });
    },
    [isPolling, checkInterval, fetchOrderStatus, cleanup, onSuccess, onFailed]
  );

  // 停止订单状态检查
  const stopStatusCheck = useCallback(() => {
    if (statusTimerRef.current) {
      clearInterval(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    setIsPolling(false);
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        stopStatusCheck();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stopStatusCheck]);

  useEffect(() => {
    if (!showQrCode) {
      stopStatusCheck();
    }
  }, [showQrCode, stopStatusCheck]);

  // 处理倒计时
  const startCountdown = useCallback(
    (expireTime: string) => {
      // 清除可能存在的旧定时器
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }

      const expireDate = new Date(expireTime).getTime();
      const nowDate = new Date().getTime();
      let diffTime = Math.floor((expireDate - nowDate) / 1000);
      setExpiryTimestamp(diffTime);

      const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes}分${secs}秒`;
      };

      // 立即格式化一次
      setRemainingTime(formatTime(diffTime));

      // 设置定时器，每秒更新倒计时
      const timerId = window.setInterval(() => {
        diffTime -= 1;
        setExpiryTimestamp(diffTime);

        if (diffTime <= 0) {
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          // 当二维码过期时，如果状态检查定时器还在运行，也需要停止它
          stopStatusCheck();
          console.log('二维码已过期，停止状态轮询');
        } else {
          setRemainingTime(formatTime(diffTime));
        }
      }, 1000);

      countdownTimerRef.current = timerId;
    },
    [stopStatusCheck]
  );

  // 处理支付请求
  const handlePayment = useCallback(
    async (productId: string, platform = 'wechat', couponId?: number) => {
      if (!productId) {
        toast({
          title: '请选择充值套餐',
          variant: 'destructive',
        });
        return;
      }

      try {
        setLoading(true);
        // 清理之前的支付数据
        stopStatusCheck(); // 停止之前的轮询
        cleanup();
        const res = await clientFetch(`/y/v1/pay/product/${productId}`, {
          method: 'POST',
          body: {
            product_id: productId,
            platform,
            ...(couponId && { coupon_id: couponId }),
          },
          skipServiceDownToast: true,
        });

        // 检查响应状态码
        if (res?.data) {
          const data = res.data;

          // 保存支付数据
          const payData = {
            orderNo: data.order_no,
            codeUrl: data.code_url,
            expireAt: data.expire_at,
          };

          setPaymentData(payData);
          orderNoRef.current = data.order_no;

          // 存储到本地存储
          localStorage.setItem('order_no', data.order_no);
          localStorage.setItem('code_url', data.code_url);
          localStorage.setItem('expire_at', data.expire_at);

          // 启动倒计时
          startCountdown(data.expire_at);

          // 显示二维码
          setShowQrCode(true);

          // 开始轮询检查支付状态
          setTimeout(() => {
            handleStartStatusCheck(data.order_no);
          }, 100);

          return payData;
        } else {
          return null;
        }
      } catch (error) {
        console.error('支付请求失败:', error);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [cleanup, startCountdown, handleStartStatusCheck, stopStatusCheck]
  );

  // 刷新二维码
  const refreshQrCode = useCallback(
    async (productId: string, platform = 'wechat', couponId?: number) => {
      try {
        setLoading(true);
        const result = await handlePayment(productId, platform, couponId);

        if (result) {
          toast({
            title: '二维码已刷新',
            description: '请重新扫码支付',
          });
        }
      } catch (error) {
        console.error('刷新二维码失败:', error);
        toast({
          title: '刷新二维码失败',
          description: '请稍后再试',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    },
    [handlePayment]
  );

  // 关闭支付对话框
  const closePaymentDialog = useCallback(() => {
    // 清理资源
    stopStatusCheck(); // 停止轮询
    cleanup();
    setShowQrCode(false);
    return true;
  }, [cleanup, stopStatusCheck]);

  // 从本地存储恢复支付状态
  useEffect(() => {
    if (!autoResume) return;
    const storedOrderNo = localStorage.getItem('order_no');
    const storedCodeUrl = localStorage.getItem('code_url');
    const storedExpireAt = localStorage.getItem('expire_at');
    if (storedOrderNo && storedCodeUrl && storedExpireAt) {
      const expireDate = new Date(storedExpireAt).getTime();
      const nowDate = new Date().getTime();
      if (expireDate > nowDate) {
        setPaymentData({
          orderNo: storedOrderNo,
          codeUrl: storedCodeUrl,
          expireAt: storedExpireAt,
        });
        orderNoRef.current = storedOrderNo;
        startCountdown(storedExpireAt);
        setTimeout(() => {
          handleStartStatusCheck(storedOrderNo);
        }, 100);
      } else {
        cleanup();
        setExpiryTimestamp(0);
      }
    }
  }, [autoResume, cleanup, handleStartStatusCheck, startCountdown]);

  return {
    loading,
    paymentData,
    status,
    showQrCode,
    showResult,
    remainingTime,
    expiryTimestamp,
    isPolling,
    handlePayment,
    refreshQrCode,
    closePaymentDialog,
    setShowQrCode,
    setShowResult,
    setPaymentData,
    startStatusCheck: handleStartStatusCheck,
    startCountdown,
  };
}
