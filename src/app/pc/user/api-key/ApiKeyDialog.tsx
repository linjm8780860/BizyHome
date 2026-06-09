'use client';
import React, { useState, useEffect, useRef } from 'react';
import { DialogFooter, Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { VInput } from '@/components/common/ui/vInput';
import { VDatePicker } from '@/components/common/ui/vDatePicker';
import { format } from 'date-fns';
import { Info } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { ApiKey } from './types';
import { useToast } from '@/components/ui/use-toast';
import VTooltip from '@/components/pc/models/vTooltip';

const CustomSwitch = ({
  checked,
  onCheckedChange,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) => {
  return (
    <div
      className={`w-12 h-6 rounded-full cursor-pointer flex items-center transition-colors duration-200 ${checked ? 'bg-purple-600' : 'bg-gray-600'}`}
      onClick={() => onCheckedChange(!checked)}
    >
      <div
        className={`w-5 h-5 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`}
      />
    </div>
  );
};

// API密钥的对话框组件 (新建和修改)
export const ApiKeyDialog = ({
  open,
  onClose,
  onConfirm,
  initialData,
  isEditing = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (data: Partial<ApiKey>) => void;
  initialData?: ApiKey;
  isEditing?: boolean;
}) => {
  const [description, setDescription] = useState('');
  const [neverExpires, setNeverExpires] = useState(true);
  const [expiredAt, setExpiredAt] = useState<Date | undefined>(undefined);
  const [enableGold, setEnableGold] = useState(false);
  const [goldQuota, setGoldQuota] = useState<number | string>(0);
  const [isGoldForbidden, setIsGoldForbidden] = useState(false);
  const [enableSilver, setEnableSilver] = useState(false);
  const [silverQuota, setSilverQuota] = useState<number | string>(0);
  const { toast } = useToast();

  const goldInputRef = useRef<HTMLInputElement>(null);
  const silverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (enableGold && !isGoldForbidden) {
      setTimeout(() => {
        goldInputRef.current?.focus();
      }, 0);
    }
  }, [enableGold, isGoldForbidden]);

  useEffect(() => {
    if (enableSilver) {
      setTimeout(() => {
        silverInputRef.current?.focus();
      }, 0);
    }
  }, [enableSilver]);

  useEffect(() => {
    if (open) {
      if (isEditing && initialData) {
        setDescription(initialData.description || '');
        setNeverExpires(!initialData.expired_at);
        setExpiredAt(initialData.expired_at ? new Date(initialData.expired_at) : undefined);

        const goldLimit = initialData.quota_limit_charge_coin;
        // 配额大于0或为-1(禁用)时，默认开启开关
        setEnableGold(goldLimit > 0 || goldLimit === -1);
        setGoldQuota(goldLimit === -1 ? -1 : goldLimit);
        setIsGoldForbidden(goldLimit === -1);

        const silverLimit = initialData.quota_limit_gift_coin;
        // 配额大于0时，默认开启开关
        setEnableSilver(silverLimit > 0);
        setSilverQuota(silverLimit);
      } else {
        setDescription('');
        setNeverExpires(true);
        setExpiredAt(undefined);
        setEnableGold(false);
        setGoldQuota(0);
        setIsGoldForbidden(false);
        setEnableSilver(false);
        setSilverQuota(0);
      }
    }
  }, [open, isEditing, initialData]);

  const handleConfirm = () => {
    const data: any = {
      description,
    };

    if (isEditing) {
      data.id = initialData?.id;
    }

    if (!neverExpires) {
      if (!expiredAt) {
        toast({
          title: '请设置有效期或开启永久有效',
          variant: 'destructive',
        });
        return;
      }
      data.expired_at = format(expiredAt, 'yyyy-MM-dd HH:mm:ss');
    } else if (isEditing) {
      // 仅在修改且选择永不过期时传入 null
      data.expired_at = null;
    }

    if (enableGold) {
      data.quota_limit_charge_coin = isGoldForbidden ? -1 : Number(goldQuota);
    } else if (isEditing) {
      // 仅在修改且关闭金币配额时传入 0
      data.quota_limit_charge_coin = 0;
    }

    if (enableSilver) {
      data.quota_limit_gift_coin = Number(silverQuota);
    } else if (isEditing) {
      // 仅在修改且关闭银币配额时传入 0
      data.quota_limit_gift_coin = 0;
    }

    onConfirm(data);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        onOpenAutoFocus={e => e.preventDefault()}
        className={`bg-[#020617] border-slate-800 p-8 rounded-xl max-w-lg flex flex-col overflow-hidden ${
          isEditing ? 'h-[88vh]' : 'h-auto'
        }`}
      >
        <DialogTitle className="text-xl font-bold mb-4 text-white text-left">
          {isEditing ? '修改 API 密钥' : '新建 API 密钥'}
        </DialogTitle>

        <div className="flex-1 overflow-y-auto pr-2 scrollbar-hidden space-y-6">
          {/* 描述 */}
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">
              密钥描述（选填）
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value.slice(0, 127))}
              placeholder="例如：个人项目、测试用途等"
              className="w-full px-4 py-3 bg-[#0f172a] text-white rounded-lg border border-slate-700 text-sm focus:outline-none focus:border-violet-500 transition-colors"
            />
            <p className="text-[10px] text-slate-500 mt-1 text-right">{description.length}/128</p>
          </div>

          {isEditing && (
            <>
              {/* 有效期 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-400">有效期</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">永不过期</span>
                    <CustomSwitch checked={neverExpires} onCheckedChange={setNeverExpires} />
                  </div>
                </div>
                {!neverExpires && (
                  <VDatePicker
                    date={expiredAt}
                    onDateChange={setExpiredAt}
                    placeholder="选择失效日期和时间"
                    minDate={new Date()}
                  />
                )}
              </div>

              {/* 配额 */}
              <div className="space-y-4">
                <label className="block text-sm font-medium text-slate-400">配额（BZ币）</label>

                {/* 金币 */}
                <div className="p-4 bg-[#0f172a] rounded-lg border border-slate-800/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        className="w-4 h-4"
                        src="https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp"
                        alt="Gold Coin"
                      />
                      <span className="text-sm text-slate-300">金币配额</span>
                    </div>
                    <CustomSwitch
                      checked={enableGold}
                      onCheckedChange={v => {
                        setEnableGold(v);
                        if (v) setGoldQuota(0);
                      }}
                    />
                  </div>

                  {enableGold && (
                    <div className="flex flex-col gap-3">
                      {!isGoldForbidden && (
                        <VInput
                          ref={goldInputRef}
                          type="number"
                          disabled={isGoldForbidden}
                          value={goldQuota}
                          onChange={v => setGoldQuota(v)}
                          onBlur={() => {
                            const val = Number(goldQuota);
                            if (isNaN(val) || val < 0) {
                              setGoldQuota(0);
                            } else {
                              setGoldQuota(val);
                            }
                          }}
                          wrapperClassName="w-full"
                          min={0}
                          step={1}
                          numberControls
                        />
                      )}
                      <VTooltip
                        content={
                          <div className="flex flex-col gap-1 text-xs">
                            <p>不可花费金币。</p>
                            <p>仅能使用金币的场景，会提示余额不足。</p>
                            <p>
                              金币银币都可使用的场景，只能花费银币，当银币不足时，会提示余额不足。
                            </p>
                          </div>
                        }
                      >
                        <div className="flex items-center gap-2 w-fit">
                          <Checkbox
                            id="gold-forbidden"
                            checked={isGoldForbidden}
                            onCheckedChange={(v: boolean) => {
                              setIsGoldForbidden(!!v);
                              setGoldQuota(v ? -1 : 0);
                            }}
                            className="data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600 border-slate-600"
                          />
                          <label
                            htmlFor="gold-forbidden"
                            className="text-xs text-slate-400 cursor-pointer"
                          >
                            禁用金币
                          </label>
                        </div>
                      </VTooltip>
                    </div>
                  )}
                </div>

                {/* 银币 */}
                <div className="p-4 bg-[#0f172a] rounded-lg border border-slate-800/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        className="w-4 h-4"
                        src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
                        alt="Silver Coin"
                      />
                      <span className="text-sm text-slate-300">银币配额</span>
                    </div>
                    <CustomSwitch
                      checked={enableSilver}
                      onCheckedChange={v => {
                        setEnableSilver(v);
                        if (v) setSilverQuota(0);
                      }}
                    />
                  </div>

                  {enableSilver && (
                    <VInput
                      ref={silverInputRef}
                      type="number"
                      value={silverQuota}
                      onChange={v => setSilverQuota(v)}
                      onBlur={() => {
                        const val = Number(silverQuota);
                        if (isNaN(val) || val < 0) {
                          setSilverQuota(0);
                        } else {
                          setSilverQuota(val);
                        }
                      }}
                      wrapperClassName="w-full"
                      min={0}
                      step={1}
                      numberControls
                    />
                  )}
                </div>

                <div className="flex gap-2 text-[11px] text-slate-500 leading-relaxed bg-slate-900/50 p-3 rounded-lg border border-slate-800/30">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-violet-400/70" />
                  <p>设置为0表示不限额</p>
                </div>
                <div className="flex gap-2 text-[11px] text-slate-500 leading-relaxed bg-slate-900/50 p-3 rounded-lg border border-slate-800/30">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-violet-400/70" />
                  <p>
                    配额限制为&quot;软限制&quot;。高并发场景下实际用量可能超出设定值
                    5%-20%，建议预留余量。
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="flex gap-3 mt-2">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white h-11"
          >
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1 bg-violet-600 hover:bg-violet-700 text-white h-11"
          >
            确定
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
