import { body, param, query } from "express-validator";

// These validators only check shape (required fields, basic format) and
// reject 422 on structural problems. Whether a phone number is actually a
// *valid, dialable* number is checked once, in contact.service.js's
// buildContactDoc (via libphonenumber-js) - the single source of truth for
// both addContact and addContactsBulk, so bulk can fail one bad item without
// rejecting the whole batch (see the "failed"/"failures" response fields).
export const addContactValidator = [
  body("savedName").trim().notEmpty().withMessage("Name is required").isLength({ min: 1, max: 50 }).withMessage("Name must be 1-50 characters"),
  body("phone.countryCode").trim().notEmpty().withMessage("Country code is required").matches(/^\+\d{1,4}$/).withMessage("Country code must look like +91"),
  body("phone.number").trim().notEmpty().withMessage("Phone number is required").isNumeric().withMessage("Phone number must contain only digits"),
];

export const bulkAddContactsValidator = [
  body("contacts").isArray({ min: 1, max: 500 }).withMessage("Provide 1-500 contacts"),
  body("contacts.*.savedName").trim().notEmpty().isLength({ min: 1, max: 50 }).withMessage("Each contact needs a name (1-50 characters)"),
  body("contacts.*.phone.countryCode").trim().notEmpty().withMessage("Each contact needs a country code"),
  body("contacts.*.phone.number").trim().notEmpty().withMessage("Each contact needs a phone number"),
];

export const contactIdParamValidator = [param("id").isMongoId().withMessage("Invalid contact id")];

export const listContactsValidator = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer").toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50").toInt(),
];
