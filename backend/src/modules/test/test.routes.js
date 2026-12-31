import { Router } from 'express';
import { testController } from './test.controller.js';

const router = Router();

router.get('/', testController.testUrlMethod);
router.post('/', testController.testUrlMethod);
router.get('/otp', testController.testOtpMethod);
router.get('/otp/validate', testController.testOtpValidateMethod);
router.get('/checksub', testController.testChecksubMethod);
router.get('/subscribe', testController.testSubscribeMethod);
router.get('/dcb', testController.dummyDcbDirectory);
router.get('/dcb/config/public', testController.dummyDcbPublicConfig);
router.get('/dcb/subscriptions', testController.dummyDcbSubscriptions);
router.post('/dcb/pincode', testController.dummyDcbPincode);
router.post('/dcb/confirm', testController.dummyDcbConfirm);
router.put('/dcb/confirmation', testController.dummyDcbConfirm);
router.post('/dcb/confirmation', testController.dummyDcbConfirm);
router.post('/dcb/proxy', testController.proxyDcbRequest);

// Local Asiacell Iraq (Beecell Java Gateway) Mock Simulator
router.get('/asiacell/api/v1/service', testController.dummyAsiacellService);
router.get('/asiacell/api/v1/otp/js', testController.dummyAsiacellGetJs);
router.post('/asiacell/api/v1/otp/send-pin', testController.dummyAsiacellSendPin);
router.post('/asiacell/api/v1/otp/verify-pin', testController.dummyAsiacellVerifyPin);
router.get('/asiacell/api/v1/subscribers/:msisdn/info', testController.dummyAsiacellInfo);

// Local Orange Burkina Faso mock operator
router.get('/orange-bf/subapi/checksub', testController.dummyOrangeBfChecksub);
router.post('/orange-bf/subapi/checksub', testController.dummyOrangeBfChecksub);
router.get('/orange-bf/subapi/auth/otp/generate', testController.dummyOrangeBfGenerateOtp);
router.post('/orange-bf/subapi/auth/otp/generate', testController.dummyOrangeBfGenerateOtp);
router.get('/orange-bf/subapi/auth/otp/validate', testController.dummyOrangeBfValidateOtp);
router.post('/orange-bf/subapi/auth/otp/validate', testController.dummyOrangeBfValidateOtp);
router.get('/orange-bf/subapi/unsub', testController.dummyOrangeBfUnsub);
router.post('/orange-bf/subapi/unsub', testController.dummyOrangeBfUnsub);
router.get('/orange-bf/Subs_Engine/subscription/sync', testController.dummyOrangeBfSync);
router.post('/orange-bf/Subs_Engine/subscription/sync', testController.dummyOrangeBfSync);

export default router;
