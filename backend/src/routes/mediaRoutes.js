const express = require("express");

const { uploadMedia } = require("../controllers/mediaController");
const {
	parseMediaUpload,
	requireUploadCapability,
} = require("../middleware/mediaUpload");

const router = express.Router();

router.post("/upload", requireUploadCapability, parseMediaUpload, uploadMedia);

module.exports = router;
