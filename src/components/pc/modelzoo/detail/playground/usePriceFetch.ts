import { useState, useCallback, useRef, useEffect } from 'react';
import { TrdApiInputParam, modelzooService } from '@/services/modelzooService';
import { sanitizeFormValues, allBillingDimsFilled } from './formUtils';

export function usePriceFetch(
  endpoint: string,
  billingUnit: string | undefined,
  inputParams: TrdApiInputParam[]
) {
  const [price, setPrice] = useState<string>('0');
  const [coinType, setCoinType] = useState<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isMToken = billingUnit?.toLowerCase() === 'mtoken';

  const fetchPrice = useCallback(
    (values: Record<string, any>, immediate = false) => {
      if (isMToken) return;
      if (!immediate && debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (!allBillingDimsFilled(values, inputParams)) {
        setPrice('0');
        setCoinType(0);
        return;
      }

      const doFetch = () => {
        modelzooService
          .getIndicativePrice(endpoint, sanitizeFormValues(values))
          .then(res => {
            setPrice(res.data.result);
            setCoinType(res.data.coin_type);
          })
          .catch(() => {
            setPrice('0');
            setCoinType(0);
          });
      };

      if (immediate) {
        doFetch();
      } else {
        debounceTimerRef.current = setTimeout(doFetch, 500);
      }
    },
    [endpoint, inputParams, isMToken]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  return { price, coinType, isMToken, fetchPrice };
}
