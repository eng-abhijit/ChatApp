import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { env } from "../config/env.js";
import { Session } from "../model/session.model.js";
import { TOKEN_PURPOSE } from "../constants/auth.constants.js";

const REFRESH_HASH_ROUNDS = 10;

export const generateAccessToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), email: user.email },
    env.jwt.accessTokenSecret,
    { expiresIn: env.jwt.accessTokenExpiry },
  );

export const verifyAccessToken = (token) =>
  jwt.verify(token, env.jwt.accessTokenSecret);

export const generateVerificationToken = (email) =>
  jwt.sign(
    { email, purpose: TOKEN_PURPOSE.REGISTRATION },
    env.jwt.verificationTokenSecret,
    { expiresIn: env.jwt.verificationTokenExpiry },
  );

export const verifyVerificationToken = (token) => {
  const payload = jwt.verify(token, env.jwt.verificationTokenSecret);
  if (payload.purpose !== TOKEN_PURPOSE.REGISTRATION) {
    throw new Error("Invalid token purpose");
  }
  return payload;
};

/**
 * Creates a Session document + a signed refresh token bound to it, and stores
 * a bcrypt hash of the raw token (never the raw token) on the session.
 */
export const issueRefreshToken = async ({ userId, rememberMe, userAgent, ip }) => {
  const expiryString = rememberMe
    ? env.jwt.refreshTokenExpiryRememberMe
    : env.jwt.refreshTokenExpiry;
  const expiresAt = new Date(Date.now() + parseDurationToMs(expiryString));

  const session = await Session.create({
    user: userId,
    refreshTokenHash: "pending",
    userAgent,
    ip,
    expiresAt,
  });

  const refreshToken = jwt.sign(
    { sub: userId.toString(), sid: session._id.toString() },
    env.jwt.refreshTokenSecret,
    { expiresIn: expiryString },
  );

  session.refreshTokenHash = await bcrypt.hash(refreshToken, REFRESH_HASH_ROUNDS);
  await session.save();

  return { refreshToken, session };
};

/**
 * Verifies a refresh token against its bound session, rejecting reused/expired/
 * revoked tokens. Returns the session + userId on success.
 */
export const verifyRefreshToken = async (refreshToken) => {
  const payload = jwt.verify(refreshToken, env.jwt.refreshTokenSecret);
  const session = await Session.findById(payload.sid);

  if (!session || session.revoked || session.user.toString() !== payload.sub) {
    throw new Error("Invalid session");
  }
  if (session.expiresAt < new Date()) {
    throw new Error("Session expired");
  }

  const isMatch = await bcrypt.compare(refreshToken, session.refreshTokenHash);
  if (!isMatch) {
    // Token doesn't match the hash on record - treat as compromised and revoke.
    session.revoked = true;
    await session.save();
    throw new Error("Token reuse detected");
  }

  return { session, userId: payload.sub };
};

export const revokeSession = async (sessionId) => {
  await Session.findByIdAndUpdate(sessionId, { revoked: true });
};

export function parseDurationToMs(duration) {
  const match = /^(\d+)([smhd])$/.exec(duration);
  if (!match) return 0;
  const value = Number(match[1]);
  const unitMs = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  return value * unitMs;
}
