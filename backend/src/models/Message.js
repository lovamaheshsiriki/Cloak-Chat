const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema(
    {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        resourceType: { type: String, enum: ["image", "raw"], required: true },
        mimeType: { type: String, required: true },
        fileName: { type: String, required: true, maxlength: 140 },
        fileSize: { type: Number, required: true, min: 1 },
        format: { type: String },
        width: { type: Number },
        height: { type: Number },
    },
    { _id: false }
);

const messageSchema = new mongoose.Schema(
    {
        roomCode: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
            index: true,
        },

        senderId: {
            type: String,
            required: true,
            trim: true,
        },

        type: {
            type: String,
            enum: ["text", "image", "file", "system"],
            default: "text",
        },

        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 5000,
        },

        media: {
            type: mediaSchema,
            default: undefined,
        },

        // Users whose clients confirmed receiving this message
        deliveredTo: [
            {
                type: String,
                trim: true,
            },
        ],

        // Users who confirmed reading this message
        readBy: [
            {
                type: String,
                trim: true,
            },
        ],
    },
    {
        timestamps: true,
    }
);

messageSchema.index({
    roomCode: 1,
    createdAt: 1,
});

module.exports = mongoose.model(
    "Message",
    messageSchema
);