import { Router } from 'express';

const router = Router();

// Mock OTP Send endpoint (accepts any msisdn, master OTP is 1234)
router.all('/otp', (req, res) => {
  const msisdn = req.query.msisdn || req.body?.msisdn || '';
  if (!msisdn) {
    return res.status(400).json({ responseCode: '400', responseMessage: 'Missing msisdn' });
  }
  return res.json({
    responseCode: '0',
    responseMessage: 'OTP sent successfully (use 1234)',
    txid: `mock-tx-${Date.now()}`,
    msisdn,
  });
});

// Mock OTP Validate endpoint (master OTP 1234)
router.all('/otp/validate', (req, res) => {
  const otp = String(req.query.otp || req.body?.otp || '').trim();
  const msisdn = req.query.msisdn || req.body?.msisdn || '';
  if (otp === '1234') {
    return res.json({
      responseCode: '0',
      responseMessage: 'OTP verified',
      msisdn,
    });
  }
  return res.json({
    responseCode: '1002',
    responseMessage: 'Invalid OTP (hint: use 1234 for local mock test)',
  });
});

// Mock CheckSub endpoint (?status=active to simulate already subscribed)
router.all('/checksub', (req, res) => {
  const status = String(req.query.status || req.body?.status || 'inactive').toLowerCase();
  return res.json({
    responseCode: '0',
    status: status === 'active' ? 'ACTIVE' : 'INACTIVE',
    active: status === 'active',
  });
});

// Mock Subscribe endpoint (?outcome=low_balance|pending|error)
router.all('/subscribe', (req, res) => {
  const outcome = String(req.query.outcome || req.body?.outcome || 'success').toLowerCase();
  if (outcome === 'low_balance') {
    return res.json({ responseCode: '402', status: 'LOW_BALANCE', message: 'Insufficient balance' });
  }
  if (outcome === 'pending') {
    return res.json({ responseCode: '102', status: 'PENDING', message: 'Activation pending' });
  }
  if (outcome === 'error') {
    return res.status(500).json({ responseCode: '500', status: 'ERROR', message: 'Mock error' });
  }
  return res.json({
    responseCode: '0',
    status: 'SUBSCRIBED',
    message: 'Subscription activated successfully',
  });
});

export default router;
