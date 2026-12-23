import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amountMinorUnits: {
      type: Number,
      required: true,
      min: 1,
      max: 100_000_000_000,
      validate: Number.isSafeInteger,
    },
    contributionDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    paymentMode: {
      type: String,
      enum: ["online", "cash", "card", "bank_transfer", "upi"],
      default: "online",
      required: true,
    },
    imageUrl: {
      type: String,
      default: null,
    },
    imagePublicId: {
      type: String,
      default: null,
      select: false,
    },
  },
  { timestamps: true },
);

contributionSchema.index({ tripId: 1, createdAt: -1 });
contributionSchema.index({ tripId: 1, memberId: 1 });

const Contribution = mongoose.model("Contribution", contributionSchema);

export default Contribution;
