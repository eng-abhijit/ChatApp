import mongoose from "mongoose";

const { Schema, model } = mongoose;

const otpSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    otpHash: { type: String, required: true },
    purpose: {
      type: String,
      enum: ["registration"],
      required: true,
    },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    resendCount: { type: Number, default: 0 },
    resendWindowStart: { type: Date, default: () => new Date() },
    lastSentAt: { type: Date, default: () => new Date() },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// TTL index: Mongo auto-purges documents once expiresAt has passed.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpSchema.index({ email: 1, purpose: 1, createdAt: -1 });

export const Otp = model("Otp", otpSchema);
