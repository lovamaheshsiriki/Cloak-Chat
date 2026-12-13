const messageService = require("../services/messageService");
const mediaService = require("../services/mediaService");
const mediaCapabilityService = require("../services/mediaCapabilityService");
const roomService = require("../services/roomService");
const { getIO } = require("../socket/socketManager");
const { MESSAGE_MAX_LENGTH } = require("../utils/socketValidation");

const uploadMedia = async (req, res) => {
	let uploadedMedia;
	let messageCreated = false;

	try {
		const capability = req.mediaCapability;
		if (!mediaCapabilityService.isCapabilitySocketActive(capability)) {
			return res.status(403).json({
				success: false,
				message: "You are not connected to a room",
			});
		}

		if (!req.file) {
			return res.status(400).json({ success: false, message: "Choose a file to upload" });
		}

		if (Object.keys(req.body || {}).some((field) => field !== "caption")) {
			return res.status(400).json({
				success: false,
				message: "Room and user identity come from the active socket",
			});
		}

		const caption = typeof req.body.caption === "string" ? req.body.caption.trim() : "";
		if (caption.length > MESSAGE_MAX_LENGTH) {
			return res.status(400).json({ success: false, message: "Caption is too long" });
		}

		uploadedMedia = await mediaService.uploadMedia(req.file, capability.roomCode);
		if (!mediaCapabilityService.isCapabilitySocketActive(capability)) {
			await mediaService.deleteUploadedMedia(uploadedMedia.media);
			uploadedMedia = null;
			return res.status(403).json({
				success: false,
				message: "You are not connected to a room",
			});
		}

		await roomService.touchRoomActivity(capability.roomCode);
		if (!mediaCapabilityService.isCapabilitySocketActive(capability)) {
			await mediaService.deleteUploadedMedia(uploadedMedia.media);
			uploadedMedia = null;
			return res.status(403).json({
				success: false,
				message: "You are not connected to a room",
			});
		}

		const message = await messageService.createMessage({
			roomCode: capability.roomCode,
			senderId: capability.userId,
			type: uploadedMedia.type,
			content: caption || uploadedMedia.media.fileName,
			media: uploadedMedia.media,
		});
		messageCreated = true;

		const messagePayload = messageService.toMessagePayload(message);
		getIO().to(capability.roomCode).emit("new-message", messagePayload);

		return res.status(201).json({ success: true, message: messagePayload });
	} catch (error) {
		if (uploadedMedia?.media && !messageCreated) {
			await mediaService.deleteUploadedMedia(uploadedMedia.media);
		}

		const validationErrors = new Set([
			"Choose a file to upload",
			"Unsupported file type",
			"File is too large",
			"Invalid file",
			"File type does not match its content",
			"Invalid image file",
			"Invalid text file",
			"Invalid archive file",
		]);

		if (validationErrors.has(error.message)) {
			return res.status(400).json({ success: false, message: error.message });
		}

		console.error("Media upload failed:", error.message);
		return res.status(502).json({ success: false, message: "Upload failed" });
	}
};

module.exports = {
	uploadMedia,
};
