'use strict';

const { Router } = require('express');
const axios = require('axios');
const { requireApiSecret } = require('../middleware/auth');

const router = Router();

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Expo Push Token 유효성 검사
 */
function isValidExpoPushToken(token) {
  return typeof token === 'string' && (
    token.startsWith('ExponentPushToken[') ||
    token.startsWith('ExpoPushToken[')
  );
}

/**
 * POST /api/push/send
 * 단일 or 다중 푸시 알림 발송
 *
 * Body:
 * {
 *   to: string | string[],   // Expo push token(s)
 *   title: string,
 *   body: string,
 *   data?: object,           // 앱에서 받을 추가 데이터
 *   sound?: 'default' | null,
 *   badge?: number,
 * }
 */
router.post('/send', requireApiSecret, async (req, res, next) => {
  try {
    const { to, title, body, data, sound = 'default', badge } = req.body;

    if (!to || !title || !body) {
      return res.status(400).json({ ok: false, error: 'to, title, body 필드는 필수입니다.' });
    }

    const tokens = Array.isArray(to) ? to : [to];
    const validTokens = tokens.filter(isValidExpoPushToken);

    if (validTokens.length === 0) {
      return res.status(400).json({ ok: false, error: '유효한 Expo push token이 없습니다.' });
    }

    // Expo는 최대 100개씩 배치 처리
    const BATCH_SIZE = 100;
    const results = [];

    for (let i = 0; i < validTokens.length; i += BATCH_SIZE) {
      const batch = validTokens.slice(i, i + BATCH_SIZE).map((token) => ({
        to: token,
        title,
        body,
        data: data || {},
        sound,
        ...(badge !== undefined && { badge }),
      }));

      const response = await axios.post(EXPO_PUSH_URL, batch, {
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
      });

      results.push(...(response.data?.data || []));
    }

    const failed = results.filter((r) => r.status === 'error');
    if (failed.length > 0) {
      console.warn('[Push] 일부 발송 실패:', failed);
    }

    res.json({
      ok: true,
      sent: validTokens.length,
      failed: failed.length,
      results,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/push/send-firebase
 * Firebase Admin SDK를 통한 FCM 직접 발송 (Expo 토큰 불필요, FCM 토큰 사용)
 */
router.post('/send-firebase', requireApiSecret, async (req, res, next) => {
  try {
    const { isInitialized, getAdmin } = require('../services/firebase');

    if (!isInitialized()) {
      return res.status(503).json({ ok: false, error: 'Firebase Admin SDK가 초기화되지 않았습니다.' });
    }

    const { token, title, body, data } = req.body;
    if (!token || !title || !body) {
      return res.status(400).json({ ok: false, error: 'token, title, body 필드는 필수입니다.' });
    }

    const admin = getAdmin();
    const message = {
      token,
      notification: { title, body },
      data: data ? Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])) : {},
      android: { priority: 'high' },
      apns: { payload: { aps: { sound: 'default' } } },
    };

    const result = await admin.messaging().send(message);
    res.json({ ok: true, messageId: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
