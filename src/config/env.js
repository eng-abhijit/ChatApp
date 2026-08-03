import "dotenv/config";

const REQUIRED_ENV_VARS = [
  "PORT",
  "CORS_ORIGIN",
  "MONGODB_URL",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "ACCESS_TOKEN_SECRET",
  "ACCESS_TOKEN_EXPIRY",
  "REFRESH_TOKEN_SECRET",
  "REFRESH_TOKEN_EXPIRY",
  "REFRESH_TOKEN_EXPIRY_REMEMBER_ME",
  "VERIFICATION_TOKEN_SECRET",
  "VERIFICATION_TOKEN_EXPIRY",
];

const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}`,
  );
}

export const env = {
  port: process.env.PORT,
  corsOrigin: process.env.CORS_ORIGIN,
  mongodbUrl: process.env.MONGODB_URL,
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  jwt: {
    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
    accessTokenExpiry: process.env.ACCESS_TOKEN_EXPIRY,
    refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
    refreshTokenExpiry: process.env.REFRESH_TOKEN_EXPIRY,
    refreshTokenExpiryRememberMe: process.env.REFRESH_TOKEN_EXPIRY_REMEMBER_ME,
    verificationTokenSecret: process.env.VERIFICATION_TOKEN_SECRET,
    verificationTokenExpiry: process.env.VERIFICATION_TOKEN_EXPIRY,
  },
};
