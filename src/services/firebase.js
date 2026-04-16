'use strict';

const admin = require('firebase-admin');

let initialized = false;

function initFirebase() {
  if (initialized) return;

  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;

  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    console.warn('[Firebase] 환경변수 미설정 — Firebase Admin 비활성화');
    return;
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      // Railway 환경변수에서 \n이 문자열로 들어오는 경우 처리
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    }),
  });

  initialized = true;
  console.log('[Firebase] Admin SDK 초기화 완료');
}

function getAdmin() {
  if (!initialized) {
    throw new Error('Firebase Admin SDK가 초기화되지 않았습니다.');
  }
  return admin;
}

function isInitialized() {
  return initialized;
}

module.exports = { initFirebase, getAdmin, isInitialized };
