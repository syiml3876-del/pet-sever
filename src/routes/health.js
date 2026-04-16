'use strict';

const { Router } = require('express');
const { isInitialized } = require('../services/firebase');

const router = Router();

router.get('/', (req, res) => {
  res.json({
    ok: true,
    service: 'pet-server',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    firebase: isInitialized() ? 'connected' : 'not connected',
    env: process.env.NODE_ENV || 'development',
  });
});

module.exports = router;
