/**
 * Vendor OTP expose entry points. Implementation stays in otp.service.js so
 * WAP send/verify and expose share the same visit/payout internals.
 */
import { otpService } from './otp.service.js';

export const otpExposeService = {
  exposeChecksub: (...args) => otpService.exposeChecksub(...args),
  exposeSendOtp: (...args) => otpService.exposeSendOtp(...args),
  exposeVerifyOtp: (...args) => otpService.exposeVerifyOtp(...args),
};
