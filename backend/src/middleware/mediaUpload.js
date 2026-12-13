const multer = require("multer");

const { consumeCapability } = require("../services/mediaCapabilityService");
const { getMediaLimits } = require("../validators/mediaValidator");

const limits = getMediaLimits();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 1,
    fields: 1,
    fieldSize: 8000,
    fileSize: Math.max(limits.imageBytes, limits.fileBytes),
  },
});

const requireUploadCapability = (req, res, next) => {
  try {
    const capability = consumeCapability(req.get("x-upload-capability"));

    if (!capability) {
      return res.status(403).json({
        success: false,
        message: "Upload permission expired. Please try again.",
      });
    }

    req.mediaCapability = capability;
    return next();
  } catch (error) {
    console.error("Upload authorization failed:", error.message);
    return res.status(403).json({
      success: false,
      message: "You are not connected to a room",
    });
  }
};

const parseMediaUpload = (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (!error) return next();

    const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
    const status = tooLarge ? 413 : 400;
    const message = tooLarge
      ? "File is too large"
      : error instanceof multer.MulterError
        ? "Invalid upload request"
        : "Upload failed";

    return res.status(status).json({ success: false, message });
  });
};

module.exports = {
  parseMediaUpload,
  requireUploadCapability,
};