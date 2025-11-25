/**
 * 共通の投げ銭イベント型定義
 */
export type DonationEvent = {
  id: string;              // giftId
  platform: 'GIFTERRA';
  name: string;            // userName
  amount: number;
  currency: string;
  message?: string;
  timestamp: number;       // UNIX time (ms)
  streamerId: string;
};

/**
 * GIFTERRA Webhook ペイロード型
 */
export type GifterraWebhookPayload = {
  event: string;
  data: {
    giftId: string;
    userName: string;
    amount: number;
    currency: string;
    message?: string;
    timestamp: string;      // ISO 8601
    streamerId: string;
  };
  signature?: string;
};

/**
 * オーバーレイ設定（配信者ごと）
 */
export type OverlaySettings = {
  streamerId: string;
  theme: 'light' | 'dark' | 'neon';
  primaryColor: string;          // #RRGGBB
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  minAmountToShow: number;       // この金額未満は表示しない
  animationStyle: 'slide' | 'bounce' | 'fade';
  soundEnabled: boolean;
  soundUrl?: string;             // 効果音のURL（任意）
};

/**
 * WebSocket クライアント情報
 */
export type ClientInfo = {
  streamerId: string;
  token: string;
  connectedAt: number;
};

/**
 * デフォルト設定
 */
export const DEFAULT_SETTINGS: Omit<OverlaySettings, 'streamerId'> = {
  theme: 'dark',
  primaryColor: '#8B2BE2',
  position: 'bottom-right',
  minAmountToShow: 0,
  animationStyle: 'slide',
  soundEnabled: false,
  soundUrl: undefined
};
