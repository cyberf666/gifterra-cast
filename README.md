# 🎬 Gifterra Cast

**Gifterra Cast** は GIFTERRA のギフト情報を OBS 上にキャスト表示する投げ銭アラートツールです。

配信者ごとにカスタマイズ可能な Web 設定画面を備え、テーマ・色・アニメーション・効果音などを自由に設定できます。

---

## 📋 目次

- [機能](#機能)
- [システム構成](#システム構成)
- [セットアップ](#セットアップ)
- [使い方](#使い方)
  - [サーバーの起動](#サーバーの起動)
  - [Web設定画面の開き方](#web設定画面の開き方)
  - [OBS設定方法](#obs設定方法)
  - [テスト方法](#テスト方法)
- [GIFTERRA連携](#gifterra連携)
- [API仕様](#api仕様)
- [カスタマイズ](#カスタマイズ)
- [トラブルシューティング](#トラブルシューティング)

---

## 機能

### ✨ 主要機能

- **リアルタイムアラート表示**: GIFTERRA のギフトをリアルタイムで OBS に表示
- **Web設定画面**: ブラウザから簡単に設定変更
- **配信者ごとの設定管理**: 複数の配信者を同時サポート
- **カスタマイズ可能なデザイン**: 3種類のテーマ、自由な色設定
- **柔軟な表示位置**: 5箇所から選択可能（上下左右・中央）
- **3種類のアニメーション**: スライド・バウンス・フェード
- **最低表示金額フィルター**: 一定金額以上のみ表示
- **効果音対応**: カスタム音声ファイルの再生
- **リアルタイム設定反映**: 設定変更が即座にオーバーレイに反映

### 🎨 テーマ

1. **Dark (ダーク)**: 紫グラデーションの落ち着いたデザイン
2. **Light (ライト)**: 白ベースの明るいデザイン
3. **Neon (ネオン)**: サイバーパンク風の光るデザイン

---

## システム構成

```
┌─────────────────────────────────────────────────────────────┐
│                      Gifterra Cast                          │
└─────────────────────────────────────────────────────────────┘

GIFTERRA → Webhook → Backend Server → WebSocket → OBS Overlay
                          ↕
                    Web Dashboard
                  (配信者設定UI)
```

### 技術スタック

**バックエンド**
- Node.js + TypeScript
- Express (Web フレームワーク)
- ws (WebSocket)
- メモリベース設定管理（プロトタイプ）

**フロントエンド**
- HTML5 + CSS3 + Vanilla JavaScript
- WebSocket API
- CSS Animations

---

## セットアップ

### 前提条件

- Node.js 18.x 以上
- npm または yarn

### 1. プロジェクトのセットアップ

```bash
cd gifterra-alert
```

### 2. 依存関係のインストール

```bash
npm install
```

### 3. 環境変数の設定

```bash
# .env.example をコピー
cp .env.example .env
```

`.env` ファイルを編集（デフォルトでも動作します）:

```env
# Gifterra Cast - Environment Configuration

# Server Configuration
PORT=3000

# WebSocket Configuration
WS_PATH=/overlay

# Admin Authentication (簡易認証用)
# 本番環境では必ず変更してください
ADMIN_TOKEN=dev-admin-token
```

**重要**: 本番環境では `ADMIN_TOKEN` を必ず変更してください！

---

## 使い方

### サーバーの起動

#### 開発モード（推奨）

```bash
npm run dev
```

- ファイル変更を検知して自動再起動
- TypeScript をトランスパイルせずに実行

#### 本番モード

```bash
# ビルド
npm run build

# 実行
npm start
```

### 起動確認

サーバーが正常に起動すると、以下のように表示されます:

```
🎬 ========================================
   Gifterra Cast - Server Started!
========================================== 🎬

📡 HTTP Server:       http://localhost:3000
🔌 WebSocket Path:    ws://localhost:3000/overlay
🎨 Overlay:           http://localhost:3000/overlay.html
⚙️  Dashboard:         http://localhost:3000/dashboard.html
🧪 Test Endpoint:     POST http://localhost:3000/debug/send-test-event
🔑 Admin Token:       dev-admin-token

==========================================
```

---

### Web設定画面の開き方

ブラウザで以下の URL にアクセスしてください：

```
http://localhost:3000/dashboard.html?streamerId=YOUR_STREAMER_ID&adminToken=dev-admin-token
```

#### パラメータ

- `streamerId`: あなたの配信者ID（任意の文字列）
  - 例: `streamer_abc123`
- `adminToken`: 管理者トークン（`.env` で設定したもの）
  - デフォルト: `dev-admin-token`

#### 設定可能な項目

| 項目 | 説明 |
|------|------|
| **テーマ** | Dark / Light / Neon から選択 |
| **メインカラー** | カラーピッカーまたは16進数カラーコード |
| **表示位置** | 左上 / 右上 / 左下 / 右下 / 中央 |
| **最低表示金額** | この金額未満は表示しない（0 = すべて表示） |
| **アニメーション** | Slide / Bounce / Fade |
| **効果音** | 有効/無効、音声ファイルURL |

#### 機能ボタン

- **💾 設定を保存**: 設定をサーバーに保存
- **🧪 テスト送信**: テストイベントを送信してアラート表示を確認
- **🔄 設定を再読み込み**: サーバーから最新の設定を取得

---

### OBS設定方法

#### 1. OBSを起動

#### 2. 新しいソースを追加

1. 「ソース」パネルの **「+」** をクリック
2. **「ブラウザ」** を選択
3. 任意の名前を入力（例: `Gifterra Cast Alert`）

#### 3. ブラウザソースの設定

以下のように設定してください:

| 項目 | 値 |
|------|-----|
| **URL** | `http://localhost:3000/overlay.html?streamerId=YOUR_STREAMER_ID&token=YOUR_TOKEN` |
| **幅** | `1920` |
| **高さ** | `1080` |
| **カスタムCSS** | （空欄でOK） |

**URLパラメータの例:**
```
http://localhost:3000/overlay.html?streamerId=streamer_abc123&token=my_secure_token
```

#### 4. その他の設定

- ☑️ **「ページがアクティブでないときにソースをシャットダウンする」のチェックを外す**
- ☑️ **「ブラウザソースハードウェアアクセラレーション」を有効にする（推奨）**

#### 5. 配置調整

- アラートは設定した位置（デフォルト: 右下）に表示されます
- 必要に応じてソースの位置を調整してください

---

### テスト方法

サーバーを起動した状態で、以下の方法でアラート表示をテストできます。

#### 方法1: ダッシュボードから（推奨）

1. Web設定画面（dashboard.html）を開く
2. **「🧪 テスト送信」** ボタンをクリック
3. OBS 上にテストアラートが表示されることを確認

#### 方法2: テストスクリプトを使用

```bash
# デフォルトのテストイベントを送信
npm run test:webhook

# または
node scripts/test-webhook.js
```

#### 方法3: curl コマンドを使用

```bash
curl -X POST http://localhost:3000/debug/send-test-event \
  -H "Content-Type: application/json" \
  -d '{
    "streamerId": "streamer_test",
    "name": "テストユーザー",
    "amount": 1500,
    "message": "応援してます!"
  }'
```

#### 方法4: PowerShell（Windows）

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/debug/send-test-event" -Method POST -ContentType "application/json" -Body '{
  "streamerId": "streamer_test",
  "name": "テストユーザー",
  "amount": 1500,
  "message": "応援してます!"
}'
```

#### 確認事項

✅ OBSのブラウザソースにアラートが表示されるか
✅ 名前・金額・メッセージが正しく表示されるか
✅ 設定したテーマ・色・アニメーションが適用されているか
✅ 最低表示金額フィルターが機能しているか
✅ 効果音が再生されるか（設定している場合）

---

## GIFTERRA連携

### 実際の連携手順

#### 1. Webhook URLを設定

GIFTERRA の管理画面で以下のURLを設定してください:

```
https://your-domain.com/webhook/gifterra
```

#### 2. ローカル開発の場合

ngrok などを使用してトンネリングが必要です:

```bash
# ngrok をインストール (https://ngrok.com/)
ngrok http 3000
```

ngrokが表示する `https://xxx.ngrok.io` を GIFTERRA の Webhook URL に設定します。

**例:**
```
https://abc123.ngrok.io/webhook/gifterra
```

#### 3. 本番環境へのデプロイ

- **推奨プラットフォーム**: VPS (Vultr, DigitalOcean) / Heroku / AWS / Azure
- **HTTPS必須**: Let's Encrypt などで証明書を取得
- **WebSocket対応**: リバースプロキシ（Nginx, Caddy）の設定が必要

#### 4. 署名検証（本番環境）

本番環境では、Webhook の署名検証を実装してください。

現在は src/server.ts の `verifyWebhookSignature` 関数でダミー実装になっています。

---

## API仕様

### Webhook エンドポイント

#### `POST /webhook/gifterra`

GIFTERRA からの Webhook を受信するエンドポイント

**リクエスト例:**

```json
{
  "event": "gift.created",
  "data": {
    "giftId": "gift_123456",
    "userName": "応援するユーザー",
    "amount": 1500,
    "currency": "JPY",
    "message": "応援してます!",
    "timestamp": "2025-11-26T12:34:56Z",
    "streamerId": "streamer_abc123"
  },
  "signature": "HMAC_SIGNATURE"
}
```

**レスポンス:**

```json
{
  "success": true,
  "eventId": "gift_123456",
  "clientsNotified": 1
}
```

---

### Settings API

#### `GET /api/settings/:streamerId`

配信者の設定を取得

**レスポンス例:**

```json
{
  "streamerId": "streamer_test",
  "theme": "dark",
  "primaryColor": "#8B2BE2",
  "position": "bottom-right",
  "minAmountToShow": 0,
  "animationStyle": "slide",
  "soundEnabled": false,
  "soundUrl": null
}
```

#### `POST /api/settings/:streamerId?adminToken=XXX`

配信者の設定を保存（要認証）

**リクエスト例:**

```json
{
  "theme": "neon",
  "primaryColor": "#FF00FF",
  "position": "center",
  "minAmountToShow": 1000,
  "animationStyle": "bounce",
  "soundEnabled": true,
  "soundUrl": "https://example.com/sound.mp3"
}
```

---

### Debug エンドポイント

#### `POST /debug/send-test-event`

テストイベント送信（開発用）

**リクエスト例:**

```json
{
  "streamerId": "streamer_test",
  "name": "テストユーザー",
  "amount": 1000,
  "message": "テストメッセージ"
}
```

#### `GET /debug/settings?adminToken=XXX`

すべての設定を取得（デバッグ用）

---

### WebSocket

#### 接続

```
ws://localhost:3000/overlay?streamerId=XXX&token=YYY
```

#### 受信メッセージ

**接続確認:**
```json
{
  "type": "connected",
  "streamerId": "streamer_test",
  "timestamp": 1700000000000
}
```

**投げ銭イベント:**
```json
{
  "type": "donation",
  "data": {
    "id": "gift_123456",
    "platform": "GIFTERRA",
    "name": "応援するユーザー",
    "amount": 1500,
    "currency": "JPY",
    "message": "応援してます!",
    "timestamp": 1700000000000,
    "streamerId": "streamer_abc123"
  }
}
```

**設定更新通知:**
```json
{
  "type": "settings-update",
  "data": {
    "streamerId": "streamer_test",
    "theme": "neon",
    ...
  }
}
```

---

## カスタマイズ

### アラート表示時間の変更

public/overlay.js の定数を編集:

```javascript
const DISPLAY_DURATION = 3000;    // 表示時間（ミリ秒）
const FADE_OUT_DURATION = 800;    // フェードアウト時間（ミリ秒）
```

### デザインの変更

public/overlay.css を編集して、以下をカスタマイズできます:

- テーマのカラースキーム（`.theme-dark`, `.theme-light`, `.theme-neon`）
- アニメーションの速度・イージング（`@keyframes`）
- フォントサイズ・スタイル
- 配置位置の微調整

### 新しいテーマの追加

1. src/types.ts に新しいテーマを追加
2. public/overlay.css にテーマスタイルを追加
3. public/dashboard.html のセレクトボックスに選択肢を追加

### データベースへの移行

現在は src/settings-manager.ts でメモリベースの設定管理を行っています。

本番環境では PostgreSQL, MongoDB などに置き換えてください。

---

## トラブルシューティング

### アラートが表示されない

#### 1. サーバーが起動しているか確認

```bash
curl http://localhost:3000/health
```

**期待される応答:**
```json
{
  "status": "ok",
  "service": "Gifterra Cast",
  "timestamp": 1700000000000,
  "clients": 0
}
```

#### 2. WebSocket 接続を確認

ブラウザの開発者ツール（F12）→ Console を開いて、以下のようなログが表示されるか確認:

```
🎬 Gifterra Cast Overlay Initialized
🔌 Connecting to WebSocket: ws://localhost:3000/overlay?streamerId=...
✅ WebSocket connected
```

#### 3. StreamerId が一致しているか確認

- OBS の URL パラメータの `streamerId`
- ダッシュボードの URL パラメータの `streamerId`
- テストイベントの `streamerId`

これらが一致していないとアラートは表示されません。

---

### WebSocket が切断される

- ファイアウォールが WebSocket をブロックしていないか確認
- プロキシ経由の場合、WebSocket に対応しているか確認
- OBS の「ページがアクティブでないときにソースをシャットダウンする」がOFFになっているか確認

---

### OBSでブラウザソースが真っ暗

- OBS のバージョンを最新にする（28.0 以上推奨）
- 「ブラウザソースハードウェアアクセラレーション」を切り替えてみる
- ブラウザキャッシュをクリア（ソースを削除して再作成）
- OBS を管理者権限で実行してみる

---

### 設定が保存できない

- `adminToken` パラメータが正しいか確認
- ブラウザのコンソールでエラーメッセージを確認
- サーバーのログでエラーを確認

---

### 効果音が再生されない

- `soundUrl` が有効な URL か確認
- 音声ファイルが CORS に対応しているか確認
- OBS のブラウザソースで音声が許可されているか確認
- ブラウザの自動再生ポリシーに注意（初回クリックが必要な場合あり）

---

## ディレクトリ構成

```
gifterra-alert/
├── src/                          # TypeScript ソースコード
│   ├── server.ts                 # メインサーバー
│   ├── types.ts                  # 型定義
│   ├── settings-manager.ts       # 設定管理
│   └── websocket-manager.ts      # WebSocket管理
├── public/                       # 静的ファイル（フロントエンド）
│   ├── overlay.html              # オーバーレイページ
│   ├── overlay.css               # オーバーレイスタイル
│   ├── overlay.js                # オーバーレイクライアント
│   ├── dashboard.html            # ダッシュボードページ
│   ├── dashboard.css             # ダッシュボードスタイル
│   └── dashboard.js              # ダッシュボードクライアント
├── scripts/                      # ユーティリティスクリプト
│   └── test-webhook.js           # テストスクリプト
├── dist/                         # ビルド出力（自動生成）
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
└── README.md
```

---

## ライセンス

MIT License

---

## サポート

問題が発生した場合は、以下を確認してください:

1. このREADMEの「トラブルシューティング」セクション
2. サーバーのコンソールログ
3. ブラウザの開発者ツール（Console, Network タブ）

---

🎉 **Gifterra Cast へようこそ！**

配信を盛り上げる素敵なアラートで、視聴者との一体感を高めましょう！
