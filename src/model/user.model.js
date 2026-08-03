import mongoose from "mongoose";

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      countryCode: { type: String, trim: true },
      number: { type: String, trim: true },
    },
    password: {
      type: String,
      select: false,
    },
    fullName: {
      type: String,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },
    fullNameLower: {
      type: String,
      index: true,
    },
    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    coverImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    bio: { type: String, maxlength: 250, default: "" },
    status: { type: String, maxlength: 100, default: "Hey there! I am using ChatApp." },
    country: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    gender: {
      type: String,
      enum: ["male", "female", "other", null],
      default: null,
    },
    dateOfBirth: { type: Date, default: null },
    isEmailVerified: { type: Boolean, default: false },
    isProfileComplete: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: null },
    accountStatus: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active",
    },
  },
  { timestamps: true },
);

userSchema.index({ "phone.countryCode": 1, "phone.number": 1 }, { unique: true, sparse: true });

userSchema.pre("save", function setFullNameLower() {
  if (this.isModified("fullName")) {
    this.fullNameLower = this.fullName?.toLowerCase() ?? "";
  }
});

// findOneAndUpdate (used by registration's upsert) bypasses "save" middleware,
// so fullNameLower needs its own hook here to stay in sync.
userSchema.pre("findOneAndUpdate", function setFullNameLowerOnUpdate() {
  const update = this.getUpdate();
  if (update?.fullName) {
    update.fullNameLower = update.fullName.toLowerCase();
  }
});

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export const User = model("User", userSchema);
