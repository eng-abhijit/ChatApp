import { verifyAccessToken } from "../services/token.service.js";

export const socketAuthMiddleware = (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error("AUTH_REQUIRED"));
  }

  try {
    const payload = verifyAccessToken(token);
    socket.userId = payload.sub;
    next();
  } catch {
    next(new Error("AUTH_INVALID"));
  }
};
