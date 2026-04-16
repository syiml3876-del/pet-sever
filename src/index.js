'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const { initFirebase } = require('./services/firebase');
const { errorHandler } = require('./middleware/errorHandler');

const healthRouter  = require('./routes/health');
const pushRouter    = require('./routes/push');
const paymentRouter = require('./routes/payment');
const emailRouter   = require('./routes/email');

// ── Firebase Admin 초기화 ───────────────────────────────────
initFirebase();

// ── Express 앱 설정 ────────────────────────────────────────
const app = express();

// 보안 헤더
app.use(helmet());

// CORS — 앱에서의 요청만 허용 (필요 시 origin 추가)
app.use(cors({
  origin: '*', // React Native 앱은 origin이 없으므로 * 허용
  methods: ['GET', 'POST'],
}));

// 요청 로깅
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// JSON 파싱
app.use(express.json({ limit: '1mb' }));

// Rate Limiting — 분당 60 요청
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' },
}));

// ── 라우터 등록 ────────────────────────────────────────────
app.use('/health',       healthRouter);
app.use('/api/push',     pushRouter);
app.use('/api/payment',  paymentRouter);
app.use('/api/email',    emailRouter);

// 404
app.use((req, res) => {
  res.status(404).json({ ok: false, error: `${req.method} ${req.path} — 존재하지 않는 엔드포인트입니다.` });
});

// 에러 핸들러
app.use(errorHandler);

// ── 서버 시작 ──────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🐾 pet-server 시작 — port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  console.log(`   GET  /health`);
  console.log(`   POST /api/push/send`);
  console.log(`   POST /api/payment/confirm`);
  console.log(`   POST /api/payment/cancel`);
  console.log(`   POST /api/email/delivery\n`);
});
