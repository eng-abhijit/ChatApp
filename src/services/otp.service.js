import bcrypt from "bcrypt";
import { Otp } from "../model/otp.model.js";
import { ApiError } from "../utils/ApiError.js";
import { generateOTP } from "../utils/genarateOTP.js";
import { sendOtpEmail } from "./email.service.js";
import {
  OTP_EXPIRY_MS,
  OTP_MAX_RESENDS_PER_WINDOW,
  OTP_MAX_VERIFY_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_RESEND_WINDOW_MS,
} from "../constants/otp.constants.js";

const OTP_HASH_ROUNDS = 10;

/**
 * Issues a fresh OTP for the given email/purpose, enforcing the resend
 * cooldown and hourly resend cap. Used by both the initial "send" call and
 * subsequent "resend" calls - there is no meaningful difference between them.
 */
export const requestOtp = async (email, purpose) => {
  const existing = await Otp.findOne({ email, purpose, verified: false }).sort({
    createdAt: -1,
  });

  const now = new Date();

  if (existing) {
    const msSinceLastSent = now - existing.lastSentAt;
    if (msSinceLastSent < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - msSinceLastSent) / 1000,
      );
      throw new ApiError(
        429,
        `Please wait ${waitSeconds}s before requesting another OTP`,
      );
    }

    const withinResendWindow =
      now - existing.resendWindowStart < OTP_RESEND_WINDOW_MS;
    if (
      withinResendWindow &&
      existing.resendCount >= OTP_MAX_RESENDS_PER_WINDOW
    ) {
      throw new ApiError(
        429,
        "Maximum OTP resend attempts reached. Please try again later.",
      );
    }

    const otp = generateOTP();
    existing.otpHash = await bcrypt.hash(otp, OTP_HASH_ROUNDS);
    existing.expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
    existing.attempts = 0;
    existing.lastSentAt = now;
    existing.resendCount = withinResendWindow ? existing.resendCount + 1 : 1;
    existing.resendWindowStart = withinResendWindow
      ? existing.resendWindowStart
      : now;
    await existing.save();

    await sendOtpEmail(email, otp);
    return;
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp, OTP_HASH_ROUNDS);
  console.log("[SMOKETEST TEMP]", email, otp);

  await Otp.create({
    email,
    otpHash,
    purpose,
    expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
    lastSentAt: now,
    resendWindowStart: now,
    resendCount: 0,
  });

  await sendOtpEmail(email, otp);
};

/**
 * Verifies an OTP and, on success, marks it verified so it cannot be reused.
 */
export const verifyOtp = async (email, purpose, otp) => {
  const record = await Otp.findOne({ email, purpose, verified: false }).sort({
    createdAt: -1,
  });

  if (!record) {
    throw new ApiError(400, "OTP was not requested or has already been used");
  }
  if (record.expiresAt < new Date()) {
    throw new ApiError(400, "OTP has expired. Please request a new one.");
  }
  if (record.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
    throw new ApiError(
      429,
      "Too many incorrect attempts. Please request a new OTP.",
    );
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);
  if (!isMatch) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, "Invalid OTP");
  }

  record.verified = true;
  await record.save();
};
