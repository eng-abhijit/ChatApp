export const TOKEN_PURPOSE = {
  REGISTRATION: "registration",
};

export const REFRESH_COOKIE_NAME = "refreshToken";

export const getRefreshCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
  maxAge: maxAgeMs,
});

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
