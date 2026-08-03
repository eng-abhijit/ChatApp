import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { env } from "./config/env.js";
import apiRouter from "./route/index.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.middleware.js";
import { globalLimiter } from "./middleware/rateLimiter.middleware.js";
import { sanitizeRequest } from "./middleware/sanitize.middleware.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Populated by `npm run build` (see package.json), which builds the frontend
// straight into this folder so the backend can serve it as static files.
const clientDistPath = path.join(__dirname, "../dist");

const app = express();

app.use(
  helmet({
    // Default CSP only allows img-src 'self' data:, which would block the
    // Cloudinary-hosted profile/cover photos the SPA renders directly.
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "img-src": ["'self'", "data:", "https://res.cloudinary.com"],
        // Default directive auto-upgrades every asset request to https,
        // which breaks deployments served over plain http (no TLS/reverse
        // proxy in front) - the browser tries and fails to reach the same
        // port over TLS.
        "upgrade-insecure-requests": null,
      },
    },
  }),
);
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.use(globalLimiter);

app.get("/health", (req, res) => res.status(200).json({ success: true, message: "OK" }));

app.use("/api/v1", apiRouter);

app.use(express.static(clientDistPath));

// SPA fallback: any non-API GET request falls through to index.html so
// client-side routing (React Router) keeps working on a hard refresh/deep link.
app.get(/^\/(?!api\/|health$).*/, (req, res, next) => {
  res.sendFile(path.join(clientDistPath, "index.html"), (err) => {
    if (err) next(err);
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
