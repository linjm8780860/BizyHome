export interface ApiKey {
  id: string;
  description: string;
  secret_key: string;
  expired_at?: string;
  quota_limit_charge_coin: number;
  quota_limit_gift_coin: number;
  quota_used_charge_coin: number;
  quota_used_gift_coin: number;
}
