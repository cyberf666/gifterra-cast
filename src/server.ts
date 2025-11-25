/**
 * Gifterra Cast - メインサーバー
 */

import express, { Request, Response } from 'express';
import http from 'http';
import WebSocket from 'ws';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import { DonationEvent, GifterraWebhookPayload, OverlaySettings } from './types';
import { WebSocketManager } from './websocket-manager';
import { SettingsManager } from './settings-manager';

// 環境変数の読み込み
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const WS_PATH = process.env.WS_PATH || '/overlay';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'dev-admin-token';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// HTTP サーバーの作成
const server = http.createServer(app);

// WebSocket サーバーの作成
const wss = new WebSocket.Server({
  server,
  path: WS_PATH
});

// マネージャーの初期化
const wsManager = new WebSocketManager(wss);
const settingsManager = new SettingsManager();

// ==================== Utility Functions ====================

/**
 * GIFTERRA Webhook を DonationEvent に変換
 */
function transformGifterraPayload(payload: GifterraWebhookPayload): DonationEvent {
  return {
    id: payload.data.giftId,
    platform: 'GIFTERRA',
    name: payload.data.userName,
    amount: payload.data.amount,
    currency: payload.data.currency,
    message: payload.data.message,
    timestamp: new Date(payload.data.timestamp).getTime(),
    streamerId: payload.data.streamerId
  };
}

/**
 * ペイロードの基本的なバリデーション
 */
function validateGifterraPayload(payload: any): payload is GifterraWebhookPayload {
  return (
    payload &&
    typeof payload.event === 'string' &&
    payload.data &&
    typeof payload.data.giftId === 'string' &&
    typeof payload.data.userName === 'string' &&
    typeof payload.data.amount === 'number' &&
    typeof payload.data.currency === 'string' &&
    typeof payload.data.timestamp === 'string' &&
    typeof payload.data.streamerId === 'string'
  );
}

/**
 * 署名検証（ダミー実装）
 * NOTE: 本番環境では実際の HMAC 検証を実装する
 */
function verifyWebhookSignature(payload: GifterraWebhookPayload, signature?: string): boolean {
  // ダミー実装：常に true を返す
  // 本番では以下のような実装を行う：
  // const secret = process.env.GIFTERRA_WEBHOOK_SECRET;
  // const computedSignature = crypto.createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');
  // return computedSignature === signature;

  console.log('⚠️ Webhook signature verification is bypassed (development mode)');
  return true;
}

/**
 * 簡易認証チェック（adminToken）
 */
function checkAdminAuth(req: Request): boolean {
  const token = req.query.adminToken || req.headers['x-admin-token'];
  return token === ADMIN_TOKEN;
}

// ==================== Routes ====================

/**
 * Health Check
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Gifterra Cast',
    timestamp: Date.now(),
    clients: wsManager.getClientCount()
  });
});

/**
 * GIFTERRA Webhook エンドポイント
 */
app.post('/webhook/gifterra', (req: Request, res: Response) => {
  console.log('🎁 Received GIFTERRA webhook');

  try {
    const payload = req.body;

    // バリデーション
    if (!validateGifterraPayload(payload)) {
      console.error('❌ Invalid payload structure');
      return res.status(400).json({
        error: 'Invalid payload structure',
        received: payload
      });
    }

    // 署名検証
    if (!verifyWebhookSignature(payload, payload.signature)) {
      console.error('❌ Invalid webhook signature');
      return res.status(401).json({
        error: 'Invalid signature'
      });
    }

    // イベントタイプのチェック
    if (payload.event !== 'gift.created') {
      console.log(`ℹ️ Ignoring event type: ${payload.event}`);
      return res.status(200).json({
        message: 'Event type ignored',
        event: payload.event
      });
    }

    // DonationEvent に変換
    const donationEvent = transformGifterraPayload(payload);

    console.log('✅ Donation event created:', {
      id: donationEvent.id,
      name: donationEvent.name,
      amount: donationEvent.amount,
      streamerId: donationEvent.streamerId
    });

    // WebSocket でブロードキャスト
    wsManager.broadcastToStreamer(donationEvent.streamerId, donationEvent);

    res.status(200).json({
      success: true,
      eventId: donationEvent.id,
      clientsNotified: wsManager.getStreamerClientCount(donationEvent.streamerId)
    });

  } catch (error) {
    console.error('❌ Error processing webhook:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ==================== Settings API ====================

/**
 * GET /api/settings/:streamerId
 * 配信者の設定を取得
 */
app.get('/api/settings/:streamerId', (req: Request, res: Response) => {
  try {
    const { streamerId } = req.params;

    if (!streamerId) {
      return res.status(400).json({ error: 'streamerId is required' });
    }

    const settings = settingsManager.getSettings(streamerId);

    res.json(settings);

  } catch (error) {
    console.error('❌ Error getting settings:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/settings/:streamerId
 * 配信者の設定を保存
 * NOTE: 簡易認証（adminToken）が必要
 */
app.post('/api/settings/:streamerId', (req: Request, res: Response) => {
  try {
    // 認証チェック
    if (!checkAdminAuth(req)) {
      return res.status(401).json({ error: 'Unauthorized: Invalid admin token' });
    }

    const { streamerId } = req.params;
    const settings: Partial<OverlaySettings> = req.body;

    if (!streamerId) {
      return res.status(400).json({ error: 'streamerId is required' });
    }

    // 設定を保存
    const updated = settingsManager.saveSettings(streamerId, settings);

    // 接続中のクライアントに設定更新を通知
    wsManager.notifySettingsUpdate(streamerId, updated);

    res.json({
      success: true,
      settings: updated
    });

  } catch (error) {
    console.error('❌ Error saving settings:', error);

    if (error instanceof Error) {
      return res.status(400).json({
        error: 'Validation error',
        message: error.message
      });
    }

    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// ==================== Debug Endpoints ====================

/**
 * POST /debug/send-test-event
 * テストイベント送信（開発用）
 */
app.post('/debug/send-test-event', (req: Request, res: Response) => {
  console.log('🧪 Debug: Sending test event');

  try {
    const {
      streamerId = 'streamer_test',
      name = 'テストユーザー',
      amount = 1000,
      message = 'これはテストメッセージです'
    } = req.body;

    const testEvent: DonationEvent = {
      id: `test_${Date.now()}`,
      platform: 'GIFTERRA',
      name,
      amount,
      currency: 'JPY',
      message,
      timestamp: Date.now(),
      streamerId
    };

    console.log('🧪 Test event:', testEvent);

    // ブロードキャスト
    wsManager.broadcastToStreamer(streamerId, testEvent);

    res.status(200).json({
      success: true,
      event: testEvent,
      clientsNotified: wsManager.getStreamerClientCount(streamerId)
    });

  } catch (error) {
    console.error('❌ Error sending test event:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /debug/settings
 * すべての設定を取得（デバッグ用）
 */
app.get('/debug/settings', (req: Request, res: Response) => {
  if (!checkAdminAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const allSettings = settingsManager.getAllSettings();
  res.json({
    count: allSettings.length,
    settings: allSettings
  });
});

// ==================== Static Pages ====================

/**
 * オーバーレイページ（OBS用）
 */
app.get('/overlay.html', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, '../public/overlay.html'));
});

/**
 * ダッシュボードページ（設定UI）
 */
app.get('/dashboard.html', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, '../public/dashboard.html'));
});

// ==================== Server Start ====================

server.listen(PORT, () => {
  console.log('');
  console.log('🎬 ========================================');
  console.log('   Gifterra Cast - Server Started!');
  console.log('========================================== 🎬');
  console.log('');
  console.log(`📡 HTTP Server:       http://localhost:${PORT}`);
  console.log(`🔌 WebSocket Path:    ws://localhost:${PORT}${WS_PATH}`);
  console.log(`🎨 Overlay:           http://localhost:${PORT}/overlay.html`);
  console.log(`⚙️  Dashboard:         http://localhost:${PORT}/dashboard.html`);
  console.log(`🧪 Test Endpoint:     POST http://localhost:${PORT}/debug/send-test-event`);
  console.log(`🔑 Admin Token:       ${ADMIN_TOKEN}`);
  console.log('');
  console.log('==========================================');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('✅ HTTP server closed');
    process.exit(0);
  });
});
