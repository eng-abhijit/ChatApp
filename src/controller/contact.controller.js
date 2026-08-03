import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import * as contactService from "../services/contact.service.js";

export const addContact = asyncHandler(async (req, res) => {
  const contact = await contactService.addContact(req.user._id, req.body);
  res.status(201).json(new ApiResponse(201, contact, "Contact added"));
});

export const addContactsBulk = asyncHandler(async (req, res) => {
  const summary = await contactService.addContactsBulk(req.user._id, req.body.contacts);
  res.status(200).json(new ApiResponse(200, summary, "Contacts processed"));
});

export const listContacts = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const { contacts, hasMore } = await contactService.listContacts(req.user._id, { page, limit });
  res.status(200).json(new ApiResponse(200, { contacts, page, limit, hasMore }, "Contacts fetched"));
});

export const removeContact = asyncHandler(async (req, res) => {
  await contactService.removeContact(req.user._id, req.params.id);
  res.status(200).json(new ApiResponse(200, null, "Contact removed"));
});
