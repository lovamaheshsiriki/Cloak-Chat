const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },

    // Last time there was meaningful activity in the room
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },

    // When the room became empty
    // null means at least one user is currently active
    emptySince: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["active", "closed"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Room", roomSchema);