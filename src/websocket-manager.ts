import WebSocket from 'ws';
import { URL } from 'url';
import { DonationEvent, ClientInfo, OverlaySettings } from './types';

/**
 * WebSocket 接続を管理し、streamerId ベースでイベントをルーティングする
 */
export class WebSocketManager {
  private wss: WebSocket.Server;
  private clients: Map<WebSocket, ClientInfo> = new Map();

  constructor(wss: WebSocket.Server) {
    this.wss = wss;
    this.setupConnectionHandler();
  }

  /**
   * WebSocket 接続時の処理
   */
  private setupConnectionHandler(): void {
    this.wss.on('connection', (ws: WebSocket, req) => {
      console.log('📡 New WebSocket connection');

      try {
        // クエリパラメータから streamerId と token を取得
        const url = new URL(req.url || '', `http://${req.headers.host}`);
        const streamerId = url.searchParams.get('streamerId');
        const token = url.searchParams.get('token');

        if (!streamerId || !token) {
          console.error('❌ Missing streamerId or token');
          ws.close(1008, 'Missing required parameters');
          return;
        }

        // クライアント情報を保存
        const clientInfo: ClientInfo = {
          streamerId,
          token,
          connectedAt: Date.now()
        };

        this.clients.set(ws, clientInfo);
        console.log(`✅ Client registered: streamerId=${streamerId}`);

        // 接続確認メッセージを送信
        ws.send(JSON.stringify({
          type: 'connected',
          streamerId,
          timestamp: Date.now()
        }));

        // 切断時の処理
        ws.on('close', () => {
          console.log(`🔌 Client disconnected: streamerId=${streamerId}`);
          this.clients.delete(ws);
        });

        // エラー処理
        ws.on('error', (error) => {
          console.error(`❌ WebSocket error for streamerId=${streamerId}:`, error);
          this.clients.delete(ws);
        });

        // Ping/Pong for keep-alive
        ws.on('pong', () => {
          // クライアントが生きていることを確認
        });

      } catch (error) {
        console.error('❌ Connection setup error:', error);
        ws.close(1011, 'Internal server error');
      }
    });

    // 定期的な ping 送信 (30秒ごと)
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        }
      });
    }, 30000);
  }

  /**
   * 特定の streamerId を持つクライアントに DonationEvent をブロードキャスト
   */
  public broadcastToStreamer(streamerId: string, event: DonationEvent): void {
    let sentCount = 0;

    this.clients.forEach((clientInfo, ws) => {
      if (clientInfo.streamerId === streamerId && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({
            type: 'donation',
            data: event
          }));
          sentCount++;
        } catch (error) {
          console.error(`❌ Failed to send to client:`, error);
        }
      }
    });

    console.log(`📤 Broadcasted donation to ${sentCount} client(s) for streamerId=${streamerId}`);
  }

  /**
   * 全クライアントにブロードキャスト（デバッグ用）
   */
  public broadcastToAll(event: DonationEvent): void {
    let sentCount = 0;

    this.clients.forEach((clientInfo, ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({
            type: 'donation',
            data: event
          }));
          sentCount++;
        } catch (error) {
          console.error(`❌ Failed to send to client:`, error);
        }
      }
    });

    console.log(`📤 Broadcasted donation to ${sentCount} client(s) (all)`);
  }

  /**
   * 接続中のクライアント数を取得
   */
  public getClientCount(): number {
    return this.clients.size;
  }

  /**
   * 特定の streamerId のクライアント数を取得
   */
  public getStreamerClientCount(streamerId: string): number {
    let count = 0;
    this.clients.forEach((clientInfo) => {
      if (clientInfo.streamerId === streamerId) {
        count++;
      }
    });
    return count;
  }

  /**
   * 設定更新を通知（配信者の設定が変更されたとき）
   */
  public notifySettingsUpdate(streamerId: string, settings: OverlaySettings): void {
    let notifiedCount = 0;

    this.clients.forEach((clientInfo, ws) => {
      if (clientInfo.streamerId === streamerId && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({
            type: 'settings-update',
            data: settings
          }));
          notifiedCount++;
        } catch (error) {
          console.error(`❌ Failed to send settings update to client:`, error);
        }
      }
    });

    console.log(`⚙️ Notified settings update to ${notifiedCount} client(s) for streamerId=${streamerId}`);
  }
}
