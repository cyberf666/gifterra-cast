/**
 * Gifterra Cast - Dashboard Client
 * 配信者向け設定画面のクライアントスクリプト
 */

// ==================== Configuration ====================

// URLパラメータから設定を取得
const urlParams = new URLSearchParams(window.location.search);
const STREAMER_ID = urlParams.get('streamerId') || 'streamer_test';
const ADMIN_TOKEN = urlParams.get('adminToken') || 'dev-admin-token';

// API URL の構築
const API_BASE = `${window.location.protocol}//${window.location.host}`;
const SETTINGS_URL = `${API_BASE}/api/settings/${STREAMER_ID}`;
const TEST_EVENT_URL = `${API_BASE}/debug/send-test-event`;
const HEALTH_URL = `${API_BASE}/health`;

// ==================== DOM Elements ====================

const form = document.getElementById('settings-form');
const streamerIdDisplay = document.getElementById('streamer-id');
const connectionStatusDisplay = document.getElementById('connection-status');
const urlStreamerIdDisplay = document.getElementById('url-streamer-id');
const urlTokenDisplay = document.getElementById('url-token');
const statusMessage = document.getElementById('status-message');

// Form inputs
const themeSelect = document.getElementById('theme');
const primaryColorInput = document.getElementById('primaryColor');
const primaryColorTextInput = document.getElementById('primaryColorText');
const positionRadios = document.querySelectorAll('input[name="position"]');
const minAmountInput = document.getElementById('minAmountToShow');
const animationStyleSelect = document.getElementById('animationStyle');
const soundEnabledCheckbox = document.getElementById('soundEnabled');
const soundUrlInput = document.getElementById('soundUrl');
const soundUrlGroup = document.getElementById('soundUrlGroup');

// Buttons
const testBtn = document.getElementById('test-btn');
const reloadBtn = document.getElementById('reload-btn');
const copyUrlBtn = document.getElementById('copy-url-btn');

// ==================== Initialization ====================

/**
 * 初期化処理
 */
async function init() {
  console.log('🎬 Gifterra Cast Dashboard Initialized');
  console.log('📡 Streamer ID:', STREAMER_ID);
  console.log('🔑 Admin Token:', ADMIN_TOKEN.substring(0, 8) + '...');

  // Display streamer ID
  streamerIdDisplay.textContent = STREAMER_ID;
  urlStreamerIdDisplay.textContent = STREAMER_ID;
  urlTokenDisplay.textContent = 'YOUR_TOKEN';

  // Check server connection
  await checkServerConnection();

  // Load current settings
  await loadSettings();

  // Setup event listeners
  setupEventListeners();
}

// ==================== Server Connection ====================

/**
 * サーバー接続をチェック
 */
async function checkServerConnection() {
  try {
    const response = await fetch(HEALTH_URL);
    if (response.ok) {
      connectionStatusDisplay.textContent = '✅ 接続中';
      connectionStatusDisplay.style.color = '#28a745';
    } else {
      throw new Error('Server returned non-OK status');
    }
  } catch (error) {
    console.error('❌ Server connection failed:', error);
    connectionStatusDisplay.textContent = '❌ 切断';
    connectionStatusDisplay.style.color = '#dc3545';
    showStatus('サーバーに接続できません', 'error');
  }
}

// ==================== Settings Management ====================

/**
 * 設定を読み込み
 */
async function loadSettings() {
  try {
    console.log('⚙️ Loading settings...');
    const response = await fetch(SETTINGS_URL);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const settings = await response.json();
    applySettingsToForm(settings);

    console.log('✅ Settings loaded:', settings);

  } catch (error) {
    console.error('❌ Failed to load settings:', error);
    showStatus('設定の読み込みに失敗しました', 'error');
  }
}

/**
 * 設定をフォームに適用
 */
function applySettingsToForm(settings) {
  // Theme
  if (settings.theme) {
    themeSelect.value = settings.theme;
  }

  // Primary Color
  if (settings.primaryColor) {
    primaryColorInput.value = settings.primaryColor;
    primaryColorTextInput.value = settings.primaryColor;
  }

  // Position
  if (settings.position) {
    positionRadios.forEach((radio) => {
      radio.checked = radio.value === settings.position;
    });
  }

  // Min Amount
  if (settings.minAmountToShow !== undefined) {
    minAmountInput.value = settings.minAmountToShow;
  }

  // Animation Style
  if (settings.animationStyle) {
    animationStyleSelect.value = settings.animationStyle;
  }

  // Sound
  if (settings.soundEnabled !== undefined) {
    soundEnabledCheckbox.checked = settings.soundEnabled;
    toggleSoundUrlGroup();
  }

  if (settings.soundUrl) {
    soundUrlInput.value = settings.soundUrl;
  }
}

/**
 * フォームから設定を取得
 */
function getSettingsFromForm() {
  const selectedPosition = Array.from(positionRadios).find((radio) => radio.checked);

  return {
    theme: themeSelect.value,
    primaryColor: primaryColorTextInput.value,
    position: selectedPosition ? selectedPosition.value : 'bottom-right',
    minAmountToShow: parseInt(minAmountInput.value, 10),
    animationStyle: animationStyleSelect.value,
    soundEnabled: soundEnabledCheckbox.checked,
    soundUrl: soundEnabledCheckbox.checked ? soundUrlInput.value : undefined
  };
}

/**
 * 設定を保存
 */
async function saveSettings(settings) {
  try {
    console.log('💾 Saving settings...');

    const response = await fetch(`${SETTINGS_URL}?adminToken=${ADMIN_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(settings)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Settings saved:', result);

    showStatus('設定を保存しました！', 'success');

  } catch (error) {
    console.error('❌ Failed to save settings:', error);
    showStatus(`保存に失敗しました: ${error.message}`, 'error');
  }
}

// ==================== Event Listeners ====================

/**
 * イベントリスナーをセットアップ
 */
function setupEventListeners() {
  // Form submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const settings = getSettingsFromForm();
    await saveSettings(settings);
  });

  // Test button
  testBtn.addEventListener('click', async () => {
    await sendTestEvent();
  });

  // Reload button
  reloadBtn.addEventListener('click', async () => {
    await loadSettings();
    showStatus('設定を再読み込みしました', 'info');
  });

  // Copy URL button
  copyUrlBtn.addEventListener('click', () => {
    copyOverlayUrl();
  });

  // Color picker sync
  primaryColorInput.addEventListener('input', (e) => {
    primaryColorTextInput.value = e.target.value.toUpperCase();
  });

  primaryColorTextInput.addEventListener('input', (e) => {
    const value = e.target.value;
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      primaryColorInput.value = value;
    }
  });

  // Sound enabled toggle
  soundEnabledCheckbox.addEventListener('change', () => {
    toggleSoundUrlGroup();
  });
}

/**
 * Sound URL グループの表示/非表示を切り替え
 */
function toggleSoundUrlGroup() {
  soundUrlGroup.style.display = soundEnabledCheckbox.checked ? 'block' : 'none';
}

// ==================== Actions ====================

/**
 * テストイベントを送信
 */
async function sendTestEvent() {
  try {
    console.log('🧪 Sending test event...');

    const testData = {
      streamerId: STREAMER_ID,
      name: 'テストユーザー',
      amount: 1500,
      message: 'これはテストメッセージです！設定が正しく反映されているか確認してください。'
    };

    const response = await fetch(TEST_EVENT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Test event sent:', result);

    if (result.clientsNotified === 0) {
      showStatus('テストイベントを送信しました（接続中のクライアントはありません）', 'info');
    } else {
      showStatus(`テストイベントを送信しました！(${result.clientsNotified}クライアントに通知)`, 'success');
    }

  } catch (error) {
    console.error('❌ Failed to send test event:', error);
    showStatus('テストイベントの送信に失敗しました', 'error');
  }
}

/**
 * オーバーレイURLをクリップボードにコピー
 */
function copyOverlayUrl() {
  const url = `${window.location.protocol}//${window.location.host}/overlay.html?streamerId=${STREAMER_ID}&token=YOUR_TOKEN`;

  // Clipboard API を使用
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url)
      .then(() => {
        showStatus('URLをコピーしました！', 'success');
      })
      .catch((error) => {
        console.error('❌ Failed to copy:', error);
        fallbackCopyToClipboard(url);
      });
  } else {
    fallbackCopyToClipboard(url);
  }
}

/**
 * フォールバック：テキストエリアを使用してコピー
 */
function fallbackCopyToClipboard(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    document.execCommand('copy');
    showStatus('URLをコピーしました！', 'success');
  } catch (error) {
    console.error('❌ Failed to copy:', error);
    showStatus('コピーに失敗しました', 'error');
  }

  document.body.removeChild(textarea);
}

// ==================== UI Helpers ====================

/**
 * ステータスメッセージを表示
 */
function showStatus(message, type = 'info') {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  statusMessage.style.display = 'block';

  // 3秒後に自動的に非表示
  setTimeout(() => {
    statusMessage.style.display = 'none';
  }, 3000);
}

// ==================== Start ====================

// ページ読み込み完了後に初期化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
