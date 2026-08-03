import bcrypt from "bcrypt";
import { User } from "../model/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { requestOtp, verifyOtp } from "./otp.service.js";
import { linkContactsForNewUser } from "./contact.service.js";
import {
  generateAccessToken,
  generateVerificationToken,
  verifyVerificationToken,
  issueRefreshToken,
  verifyRefreshToken,
  revokeSession,
} from "./token.service.js";
import { TOKEN_PURPOSE } from "../constants/auth.constants.js";

const PASSWORD_HASH_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const sendRegistrationOtp = async (email) => {
  const existingUser = await User.findOne({ email });
  if (existingUser?.isProfileComplete) {
    throw new ApiError(
      409,
      "This email is already registered. Please login instead.",
    );
  }
  await requestOtp(email, TOKEN_PURPOSE.REGISTRATION);
};

export const verifyRegistrationOtp = async (email, otp) => {
  await verifyOtp(email, TOKEN_PURPOSE.REGISTRATION, otp);
  return generateVerificationToken(email);
};

export const completeRegistration = async ({
  verificationToken,
  fullName,
  phone,
  password,
  userAgent,
  ip,
}) => {
  let payload;
  try {
    payload = verifyVerificationToken(verificationToken);
  } catch {
    throw new ApiError(
      401,
      "Verification session is invalid or has expired. Please verify your email again.",
    );
  }

  const email = payload.email;

  const [emailTaken, phoneTaken] = await Promise.all([
    User.findOne({ email, isProfileComplete: true }),
    User.findOne({
      "phone.countryCode": phone.countryCode,
      "phone.number": phone.number,
    }),
  ]);
  if (emailTaken) {
    throw new ApiError(
      409,
      "This email is already registered. Please login instead.",
    );
  }
  if (phoneTaken) {
    throw new ApiError(409, "This phone number is already in use.");
  }

  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

  const user = await User.findOneAndUpdate(
    { email },
    {
      email,
      fullName,
      phone,
      password: passwordHash,
      isEmailVerified: true,
      isProfileComplete: true,
    },
    { upsert: true, returnDocument: "after" },
  );

  await linkContactsForNewUser(user);

  const accessToken = generateAccessToken(user);
  const { refreshToken, session } = await issueRefreshToken({
    userId: user._id,
    rememberMe: true,
    userAgent,
    ip,
  });

  return { user, accessToken, refreshToken, sessionId: session._id };
};

export const login = async ({
  identifier,
  password,
  rememberMe,
  userAgent,
  ip,
}) => {
  const isEmail = EMAIL_REGEX.test(identifier);

  const query = isEmail
    ? { email: identifier.toLowerCase() }
    : {
        $or: [
          { "phone.number": identifier },
          {
            $expr: {
              $eq: [
                { $concat: ["$phone.countryCode", "$phone.number"] },
                identifier,
              ],
            },
          },
        ],
      };

  const user = await User.findOne(query).select("+password");

  if (!user || !user.password) {
    throw new ApiError(401, "Invalid credentials");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  const accessToken = generateAccessToken(user);
  const { refreshToken, session } = await issueRefreshToken({
    userId: user._id,
    rememberMe: Boolean(rememberMe),
    userAgent,
    ip,
  });

  return { user, accessToken, refreshToken, sessionId: session._id };
};

export const refreshSession = async ({ refreshToken, userAgent, ip }) => {
  let result;
  try {
    result = await verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, "Session expired. Please login again.");
  }

  await revokeSession(result.session._id);

  const user = await User.findById(result.userId);
  if (!user) {
    throw new ApiError(401, "Session expired. Please login again.");
  }

  const rememberMe =
    result.session.expiresAt - result.session.createdAt >
    15 * 24 * 60 * 60 * 1000;

  const accessToken = generateAccessToken(user);
  const { refreshToken: newRefreshToken, session } = await issueRefreshToken({
    userId: user._id,
    rememberMe,
    userAgent,
    ip,
  });

  return {
    user,
    accessToken,
    refreshToken: newRefreshToken,
    sessionId: session._id,
  };
};

export const logout = async (refreshToken) => {
  if (!refreshToken) return;
  try {
    const { session } = await verifyRefreshToken(refreshToken);
    await revokeSession(session._id);
  } catch {
    // Token already invalid/expired - nothing to revoke.
  }
};
