import { parsePhoneNumberFromString } from "libphonenumber-js";
import { Contact } from "../model/contact.model.js";
import { User } from "../model/user.model.js";
import { ApiError } from "../utils/ApiError.js";

const isSamePhone = (a, b) => a.countryCode === b.countryCode && a.number === b.number;

const buildContactDoc = async (ownerId, ownerPhone, { savedName, phone }) => {
  const parsed = parsePhoneNumberFromString(`${phone?.countryCode ?? ""}${phone?.number ?? ""}`);
  if (!parsed || !parsed.isValid()) {
    throw new ApiError(400, "Enter a valid phone number for the selected country");
  }

  if (isSamePhone(ownerPhone, phone)) {
    throw new ApiError(400, "You can't add your own number as a contact");
  }

  const matchingUser = await User.findOne({
    "phone.countryCode": phone.countryCode,
    "phone.number": phone.number,
  });

  return {
    owner: ownerId,
    savedName,
    phone,
    contactUser: matchingUser?._id ?? null,
    isRegistered: Boolean(matchingUser),
  };
};

export const addContact = async (ownerId, payload) => {
  const owner = await User.findById(ownerId);

  const doc = await buildContactDoc(ownerId, owner.phone, payload);

  try {
    return await Contact.create(doc);
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, "This contact is already in your list");
    }
    throw err;
  }
};

export const addContactsBulk = async (ownerId, contacts) => {
  const owner = await User.findById(ownerId);

  const results = { added: 0, updated: 0, failed: 0, failures: [] };

  for (const entry of contacts) {
    try {
      const doc = await buildContactDoc(ownerId, owner.phone, entry);
      const filter = {
        owner: ownerId,
        "phone.countryCode": doc.phone.countryCode,
        "phone.number": doc.phone.number,
      };

      const alreadyExisted = await Contact.exists(filter);
      await Contact.findOneAndUpdate(filter, doc, { upsert: true });

      if (alreadyExisted) {
        results.updated += 1;
      } else {
        results.added += 1;
      }
    } catch (err) {
      results.failed += 1;
      results.failures.push({
        savedName: entry.savedName,
        phone: entry.phone,
        reason: err instanceof ApiError ? err.message : "Could not save this contact",
      });
    }
  }

  return results;
};

export const listContacts = async (ownerId, { page, limit }) => {
  const skip = (page - 1) * limit;

  const contacts = await Contact.find({ owner: ownerId })
    .sort({ savedName: 1 })
    .skip(skip)
    .limit(limit + 1)
    .populate("contactUser", "fullName profileImage isOnline lastSeen");

  const hasMore = contacts.length > limit;
  return { contacts: contacts.slice(0, limit), hasMore };
};

export const removeContact = async (ownerId, contactId) => {
  const contact = await Contact.findOneAndDelete({ _id: contactId, owner: ownerId });
  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }
};

export const isInContacts = async (ownerId, targetUserId) => {
  const exists = await Contact.exists({ owner: ownerId, contactUser: targetUserId });
  return Boolean(exists);
};

/**
 * Called after a new user completes registration - back-links any existing
 * Contact docs (across all owners) that point at this phone number but were
 * saved before this person had an account.
 */
export const linkContactsForNewUser = async (user) => {
  await Contact.updateMany(
    {
      "phone.countryCode": user.phone.countryCode,
      "phone.number": user.phone.number,
      contactUser: null,
    },
    { contactUser: user._id, isRegistered: true },
  );
};
