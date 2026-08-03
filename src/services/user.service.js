import { User } from "../model/user.model.js";
import { Contact } from "../model/contact.model.js";
import { ApiError } from "../utils/ApiError.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { uploadImageBuffer, deleteImage } from "./cloudinary.service.js";

const PROFILE_UPDATABLE_FIELDS = [
  "fullName",
  "bio",
  "status",
  "country",
  "state",
  "city",
  "gender",
  "dateOfBirth",
];

export const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return user;
};

export const updateProfile = async (userId, updates, files) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  for (const field of PROFILE_UPDATABLE_FIELDS) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  if (files?.profileImage?.[0]) {
    if (user.profileImage?.publicId) {
      await deleteImage(user.profileImage.publicId);
    }
    user.profileImage = await uploadImageBuffer(
      files.profileImage[0].buffer,
      "chat-app/profile-images",
    );
  }

  if (files?.coverImage?.[0]) {
    if (user.coverImage?.publicId) {
      await deleteImage(user.coverImage.publicId);
    }
    user.coverImage = await uploadImageBuffer(
      files.coverImage[0].buffer,
      "chat-app/cover-images",
    );
  }

  await user.save();
  return user;
};

export const removeProfileImage = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  if (user.profileImage?.publicId) {
    await deleteImage(user.profileImage.publicId);
  }
  user.profileImage = { url: null, publicId: null };
  await user.save();
  return user;
};

export const removeCoverImage = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  if (user.coverImage?.publicId) {
    await deleteImage(user.coverImage.publicId);
  }
  user.coverImage = { url: null, publicId: null };
  await user.save();
  return user;
};

export const searchUsers = async (currentUserId, { q, page, limit }) => {
  const prefix = `^${escapeRegex(q.trim().toLowerCase())}`;
  const skip = (page - 1) * limit;

  const users = await User.find({
    accountStatus: "active",
    _id: { $ne: currentUserId },
    $or: [{ fullNameLower: { $regex: prefix } }, { "phone.number": { $regex: prefix } }],
  })
    .select("fullName profileImage isOnline lastSeen bio status")
    .sort({ fullName: 1 })
    .skip(skip)
    .limit(limit + 1);

  const hasMore = users.length > limit;
  const results = users.slice(0, limit);

  const contactedUserIds = new Set(
    (
      await Contact.find({
        owner: currentUserId,
        contactUser: { $in: results.map((u) => u._id) },
      }).select("contactUser")
    ).map((c) => c.contactUser.toString()),
  );

  return {
    results: results.map((user) => ({
      ...user.toObject(),
      isContact: contactedUserIds.has(user._id.toString()),
    })),
    hasMore,
  };
};
