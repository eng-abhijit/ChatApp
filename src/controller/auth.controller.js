import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import * as authService from "../services/auth.service.js";
import { parseDurationToMs } from "../services/token.service.js";
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
} from "../constants/auth.constants.js";
import { env } from "../config/env.js";

const setRefreshCookie = (res, refreshToken, rememberMe) => {
  const expiry = rememberMe
    ? env.jwt.refreshTokenExpiryRememberMe
    : env.jwt.refreshTokenExpiry;
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getRefreshCookieOptions(parseDurationToMs(expiry)),
  );
};

export const sendRegistrationOtp = asyncHandler(async (req, res) => {
  await authService.sendRegistrationOtp(req.body.email);
  res.status(200).json(new ApiResponse(200, null, "OTP sent to your email"));
});

export const resendRegistrationOtp = asyncHandler(async (req, res) => {
  await authService.sendRegistrationOtp(req.body.email);
  res.status(200).json(new ApiResponse(200, null, "OTP resent to your email"));
});

export const verifyRegistrationOtp = asyncHandler(async (req, res) => {
  const verificationToken = await authService.verifyRegistrationOtp(
    req.body.email,
    req.body.otp,
  );
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { verificationToken },
        "Email verified successfully",
      ),
    );
});

export const completeRegistration = asyncHandler(async (req, res) => {
  const { verificationToken, fullName, phone, password } = req.body;

  const { user, accessToken, refreshToken } =
    await authService.completeRegistration({
      verificationToken,
      fullName,
      phone,
      password,
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });

  setRefreshCookie(res, refreshToken, true);

  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { user: user.toSafeJSON(), accessToken },
        "Account created successfully",
      ),
    );
});

export const login = asyncHandler(async (req, res) => {
  const { identifier, password, rememberMe } = req.body;

  const { user, accessToken, refreshToken } = await authService.login({
    identifier,
    password,
    rememberMe,
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });

  setRefreshCookie(res, refreshToken, Boolean(rememberMe));

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { user: user.toSafeJSON(), accessToken },
        "Login successful",
      ),
    );
});

export const refreshToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!incomingRefreshToken) {
    return res
      .status(401)
      .json(new ApiResponse(401, null, "Session expired. Please login again."));
  }

  const {
    user,
    accessToken,
    refreshToken: newRefreshToken,
  } = await authService.refreshSession({
    refreshToken: incomingRefreshToken,
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });

  setRefreshCookie(res, newRefreshToken, true);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { user: user.toSafeJSON(), accessToken },
        "Token refreshed",
      ),
    );
});

export const logout = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logout(incomingRefreshToken);
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions(0));
  res.status(200).json(new ApiResponse(200, null, "Logged out successfully"));
});
