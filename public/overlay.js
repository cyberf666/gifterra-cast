/**
 * Gifterra Cast - Overlay Client
 * OBS Browser Source 用クライアントスクリプト
 */

// ==================== Configuration ====================

// URLパラメータから設定を取得
const urlParams = new URLSearchParams(window.location.search);
const STREAMER_ID = urlParams.get('streamerId') || 'streamer_test';
const TOKEN = urlParams.get('token') || 'test_token';

// WebSocket URL の構築
const WS_PROTOCOL = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const WS_HOST = window.location.host;
const WS_PATH = '/overlay';
const WS_URL = `${WS_PROTOCOL}//${WS_HOST}${WS_PATH}?streamerId=${STREAMER_ID}&token=${TOKEN}`;

// API URL の構築
const API_BASE = `${window.location.protocol}//${window.location.host}`;
const SETTINGS_URL = `${API_BASE}/api/settings/${STREAMER_ID}`;

// アラート表示設定
const DISPLAY_DURATION = 3000;    // 表示時間（ミリ秒）
const FADE_OUT_DURATION = 800;    // フェードアウト時間（ミリ秒）
const QUEUE_INTERVAL = 100;       // キュー処理間隔（ミリ秒）

// ==================== State Management ====================

let ws = null;
let isConnected = false;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;
const RECONNECT_INTERVAL = 3000;

// イベントキュー
const eventQueue = [];
let isProcessingQueue = false;

// 現在の設定
let currentSettings = {
  theme: 'dark',
  primaryColor: '#8B2BE2',
  position: 'bottom-right',
  minAmountToShow: 0,
  animationStyle: 'slide',
  soundEnabled: false,
  soundUrl: null
};

// DOM 要素
const alertContainer = document.getElementById('alert-container');
const connectionStatus = document.getElementById('connection-status');
const statusText = document.getElementById('status-text');
const alertSound = document.getElementById('alert-sound');

// ==================== Initialization ====================

/**
 * 初期化処理
 */
async function init() {
  console.log('🎬 Gifterra Cast Overlay Initialized');
  console.log('📡 Streamer ID:', STREAMER_ID);
  console.log('🔑 Token:', TOKEN.substring(0, 8) + '...');

  // 設定を読み込み
  await loadSettings();

  // WebSocket 接続開始
  connectWebSocket();

  // ページ離脱時の処理
  window.addEventListener('beforeunload', () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
  });
}

// ==================== Settings Management ====================

/**
 * サーバーから設定を読み込み
 */
async function loadSettings() {
  try {
    console.log('⚙️ Loading settings from server...');
    const response = await fetch(SETTINGS_URL);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const settings = await response.json();
    applySettings(settings);

    console.log('✅ Settings loaded:', settings);

  } catch (error) {
    console.error('❌ Failed to load settings:', error);
    console.log('ℹ️ Using default settings');
    applySettings(currentSettings);
  }
}

/**
 * 設定を適用
 */
function applySettings(settings) {
  currentSettings = { ...currentSettings, ...settings };

  // Position クラスの適用
  alertContainer.className = `pos-${currentSettings.position}`;

  // 効果音の設定
  if (currentSettings.soundEnabled && currentSettings.soundUrl) {
    alertSound.src = currentSettings.soundUrl;
  }

  console.log('⚙️ Settings applied:', currentSettings);
}

// ==================== WebSocket Connection ====================

/**
 * WebSocket 接続を確立
 */
function connectWebSocket() {
  console.log('🔌 Connecting to WebSocket:', WS_URL);
  updateConnectionStatus('connecting');

  try {
    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('✅ WebSocket connected');
      isConnected = true;
      reconnectAttempts = 0;
      updateConnectionStatus('connected');
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        handleMessage(message);
      } catch (error) {
        console.error('❌ Failed to parse message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
      updateConnectionStatus('disconnected');
    };

    ws.onclose = (event) => {
      console.log('🔌 WebSocket closed:', event.code, event.reason);
      isConnected = false;
      updateConnectionStatus('disconnected');
      attemptReconnect();
    };

  } catch (error) {
    console.error('❌ Failed to create WebSocket:', error);
    attemptReconnect();
  }
}

/**
 * 再接続を試行
 */
function attemptReconnect() {
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    console.error('❌ Max reconnection attempts reached');
    return;
  }

  reconnectAttempts++;
  console.log(`🔄 Reconnecting... (Attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);

  setTimeout(() => {
    connectWebSocket();
  }, RECONNECT_INTERVAL);
}

/**
 * 接続状態の表示を更新
 */
function updateConnectionStatus(status) {
  connectionStatus.className = `status-${status}`;

  const statusMessages = {
    connected: '接続中',
    disconnected: '切断',
    connecting: '接続中...'
  };

  statusText.textContent = statusMessages[status] || status;
}

// ==================== Message Handling ====================

/**
 * WebSocket メッセージを処理
 */
function handleMessage(message) {
  console.log('📨 Received message:', message.type);

  switch (message.type) {
    case 'connected':
      console.log('✅ Server confirmed connection');
      break;

    case 'donation':
      if (message.data) {
        handleDonation(message.data);
      }
      break;

    case 'settings-update':
      if (message.data) {
        console.log('⚙️ Settings updated from server');
        applySettings(message.data);
      }
      break;

    default:
      console.warn('⚠️ Unknown message type:', message.type);
  }
}

/**
 * 投げ銭イベントを処理
 */
function handleDonation(donationEvent) {
  // 最低表示金額チェック
  if (donationEvent.amount < currentSettings.minAmountToShow) {
    console.log(`ℹ️ Donation amount ${donationEvent.amount} is below minimum ${currentSettings.minAmountToShow}, skipping`);
    return;
  }

  console.log('🎁 Donation received:', {
    name: donationEvent.name,
    amount: donationEvent.amount
  });

  addToQueue(donationEvent);
}

// ==================== Queue Management ====================

/**
 * イベントをキューに追加
 */
function addToQueue(donationEvent) {
  console.log('➕ Added to queue:', donationEvent.id);
  eventQueue.push(donationEvent);
  processQueue();
}

/**
 * キューを処理（1件ずつ順番に表示）
 */
function processQueue() {
  if (isProcessingQueue || eventQueue.length === 0) {
    return;
  }

  isProcessingQueue = true;
  const event = eventQueue.shift();

  console.log('▶️ Processing event:', event.id);
  displayAlert(event);
}

/**
 * 次のイベントを処理
 */
function processNextEvent() {
  isProcessingQueue = false;

  if (eventQueue.length > 0) {
    setTimeout(() => {
      processQueue();
    }, QUEUE_INTERVAL);
  }
}

// ==================== Alert Display ====================

/**
 * アラートを表示
 */
function displayAlert(event) {
  // 効果音を再生
  playSoundIfEnabled();

  // アラートカードを作成
  const alertCard = createAlertCard(event);

  // DOM に追加
  alertContainer.appendChild(alertCard);

  // スライドインアニメーション開始
  setTimeout(() => {
    alertCard.classList.add('slide-in');
  }, 10);

  // 表示時間後にフェードアウト
  setTimeout(() => {
    alertCard.classList.remove('slide-in');
    alertCard.classList.add('slide-out');

    // フェードアウト完了後に DOM から削除
    setTimeout(() => {
      alertCard.remove();
      processNextEvent();
    }, FADE_OUT_DURATION);

  }, DISPLAY_DURATION);
}

/**
 * アラートカード HTML を作成
 */
function createAlertCard(event) {
  const card = document.createElement('div');

  // テーマとアニメーションスタイルのクラスを適用
  card.className = `alert-card theme-${currentSettings.theme} anim-${currentSettings.animationStyle}`;

  // Primary color をカスタムプロパティとして設定
  card.style.setProperty('--primary-color', currentSettings.primaryColor);

  // 金額フォーマット
  const formattedAmount = formatCurrency(event.amount, event.currency);

  // HTML 構造
  card.innerHTML = `
    <div class="alert-header">
      <div class="alert-icon">🎁</div>
      <div class="alert-name">${escapeHtml(event.name)}</div>
    </div>
    <div class="alert-amount">${formattedAmount}</div>
    ${event.message ? `<div class="alert-message">${escapeHtml(event.message)}</div>` : ''}
  `;

  return card;
}

/**
 * 効果音を再生（設定が有効な場合）
 */
function playSoundIfEnabled() {
  if (!currentSettings.soundEnabled || !currentSettings.soundUrl) {
    return;
  }

  try {
    alertSound.currentTime = 0;
    alertSound.play().catch((error) => {
      console.warn('⚠️ Failed to play sound:', error);
    });
  } catch (error) {
    console.error('❌ Sound playback error:', error);
  }
}

// ==================== Utility Functions ====================

/**
 * 通貨フォーマット
 */
function formatCurrency(amount, currency) {
  switch (currency) {
    case 'JPY':
      return `¥${amount.toLocaleString('ja-JP')}`;
    case 'USD':
      return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    case 'EUR':
      return `€${amount.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`;
    default:
      return `${amount} ${currency}`;
  }
}

/**
 * HTML エスケープ（XSS 対策）
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==================== Start ====================

// ページ読み込み完了後に初期化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
