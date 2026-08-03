import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import * as userService from "../services/user.service.js";

export const getMe = asyncHandler(async (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, req.user.toSafeJSON(), "Profile fetched"));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(
    req.user._id,
    req.body,
    req.files,
  );
  res
    .status(200)
    .json(new ApiResponse(200, user.toSafeJSON(), "Profile updated"));
});

export const removeProfileImage = asyncHandler(async (req, res) => {
  const user = await userService.removeProfileImage(req.user._id);
  res
    .status(200)
    .json(new ApiResponse(200, user.toSafeJSON(), "Profile image removed"));
});

export const removeCoverImage = asyncHandler(async (req, res) => {
  const user = await userService.removeCoverImage(req.user._id);
  res
    .status(200)
    .json(new ApiResponse(200, user.toSafeJSON(), "Cover image removed"));
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  const {
    _id,
    fullName,
    profileImage,
    coverImage,
    bio,
    status,
    isOnline,
    lastSeen,
  } = user;
  res.status(200).json(
    new ApiResponse(
      200,
      {
        _id,
        fullName,
        profileImage,
        coverImage,
        bio,
        status,
        isOnline,
        lastSeen,
      },
      "User fetched",
    ),
  );
});

export const searchUsers = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const { results, hasMore } = await userService.searchUsers(req.user._id, {
    q: req.query.q,
    page,
    limit,
  });
  res.status(200).json(new ApiResponse(200, { results, page, limit, hasMore }, "Search results"));
});
