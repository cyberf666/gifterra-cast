/**
 * Webhook テスト用スクリプト
 *
 * 使い方:
 *   node scripts/test-webhook.js
 *   node scripts/test-webhook.js custom "カスタム名" 5000 "カスタムメッセージ"
 */

const http = require('http');

const PORT = process.env.PORT || 3000;
const HOST = 'localhost';

// コマンドライン引数を解析
const args = process.argv.slice(2);
const mode = args[0] || 'default';

let payload;

if (mode === 'custom' && args.length >= 4) {
  // カスタムモード: node test-webhook.js custom "名前" 金額 "メッセージ"
  payload = {
    event: 'gift.created',
    data: {
      giftId: `gift_${Date.now()}`,
      userName: args[1],
      amount: parseInt(args[2], 10),
      currency: 'JPY',
      message: args[3],
      timestamp: new Date().toISOString(),
      streamerId: args[4] || 'streamer_test'
    },
    signature: 'dummy_signature_for_testing'
  };
} else {
  // デフォルトモード
  payload = {
    event: 'gift.created',
    data: {
      giftId: `gift_${Date.now()}`,
      userName: '配信を応援するユーザー名',
      amount: 1500,
      currency: 'JPY',
      message: '応援してます!配信がんばってください!',
      timestamp: new Date().toISOString(),
      streamerId: 'streamer_test'
    },
    signature: 'dummy_signature_for_testing'
  };
}

const postData = JSON.stringify(payload);

const options = {
  hostname: HOST,
  port: PORT,
  path: '/webhook/gifterra',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

console.log('🧪 Sending test webhook to GIFTERRA endpoint...');
console.log('📤 Payload:', JSON.stringify(payload, null, 2));
console.log('');

const req = http.request(options, (res) => {
  console.log(`✅ Status Code: ${res.statusCode}`);
  console.log(`📋 Headers:`, res.headers);
  console.log('');

  let responseData = '';

  res.on('data', (chunk) => {
    responseData += chunk;
  });

  res.on('end', () => {
    try {
      const parsed = JSON.parse(responseData);
      console.log('📥 Response:', JSON.stringify(parsed, null, 2));
    } catch (e) {
      console.log('📥 Response (raw):', responseData);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Error:', error.message);
  console.log('');
  console.log('⚠️ Make sure the server is running on port', PORT);
});

req.write(postData);
req.end();
