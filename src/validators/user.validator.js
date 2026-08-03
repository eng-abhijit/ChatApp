import { body, param, query } from "express-validator";

export const updateProfileValidator = [
  body("fullName").optional().trim().isLength({ min: 3, max: 50 }).withMessage("Full name must be 3-50 characters"),
  body("bio").optional().trim().isLength({ max: 250 }).withMessage("Bio must be under 250 characters"),
  body("status").optional().trim().isLength({ max: 100 }).withMessage("Status must be under 100 characters"),
  body("country").optional().trim().isLength({ max: 100 }),
  body("state").optional().trim().isLength({ max: 100 }),
  body("city").optional().trim().isLength({ max: 100 }),
  body("gender").optional({ nullable: true }).isIn(["male", "female", "other"]).withMessage("Invalid gender value"),
  body("dateOfBirth").optional({ nullable: true }).isISO8601().withMessage("Invalid date of birth").toDate(),
];

export const userIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid user id"),
];

export const searchValidator = [
  query("q").trim().notEmpty().withMessage("Search query is required").isLength({ min: 1, max: 50 }).withMessage("Search query must be 1-50 characters"),
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer").toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50").toInt(),
];
