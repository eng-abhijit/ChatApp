import { sanitize } from "express-mongo-sanitize";

/**
 * Express 5 exposes `req.query` as a getter with no setter (it's re-parsed
 * from req.url on every access), so express-mongo-sanitize's own middleware
 * - which does `req.query = sanitizedTarget` - throws on every request.
 * Body and params are still plain mutable objects, so we sanitize those
 * in place instead; query-string values aren't used in any DB lookup here.
 */
export const sanitizeRequest = (req, res, next) => {
  if (req.body) sanitize(req.body);
  if (req.params) sanitize(req.params);
  next();
};
