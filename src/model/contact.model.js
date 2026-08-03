import mongoose from "mongoose";

const { Schema, model } = mongoose;

const contactSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    contactUser: { type: Schema.Types.ObjectId, ref: "User", default: null },
    savedName: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
    phone: {
      countryCode: { type: String, required: true, trim: true },
      number: { type: String, required: true, trim: true },
    },
    isRegistered: { type: Boolean, default: false },
  },
  { timestamps: true },
);

contactSchema.index(
  { owner: 1, "phone.countryCode": 1, "phone.number": 1 },
  { unique: true },
);
contactSchema.index({ "phone.countryCode": 1, "phone.number": 1 });

export const Contact = model("Contact", contactSchema);
