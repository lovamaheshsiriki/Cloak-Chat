const crypto = require("node:crypto");

const { cloudinary } = require("../config/cloudinary");
const { validateMediaFile } = require("../validators/mediaValidator");

const uploadBuffer = (buffer, options) =>
	new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
			if (error) {
				console.error("Cloudinary upload failed:", error.http_code || error.name);
				reject(new Error("Upload failed"));
				return;
			}

			if (!result?.secure_url || !result.public_id) {
				reject(new Error("Upload failed"));
				return;
			}

			resolve(result);
		});

		stream.end(buffer);
	});

const uploadMedia = async (file, roomCode) => {
	const validatedFile = await validateMediaFile(file);
	const resourceType = validatedFile.category === "image" ? "image" : "raw";
	const mediaFolder = validatedFile.category === "image" ? "images" : "files";
	const folder = `cloakchat/rooms/${roomCode}/${mediaFolder}`;
	const publicId = crypto.randomUUID() + (resourceType === "raw" ? validatedFile.extension : "");
	const result = await uploadBuffer(file.buffer, {
		folder,
		public_id: publicId,
		resource_type: resourceType,
		overwrite: false,
		unique_filename: false,
		use_filename: false,
		filename_override: validatedFile.fileName,
	});

	return {
		type: validatedFile.category,
		media: {
			url: result.secure_url,
			publicId: result.public_id,
			resourceType,
			mimeType: validatedFile.mimeType,
			fileName: validatedFile.fileName,
			fileSize: validatedFile.fileSize,
			format: result.format || validatedFile.extension.slice(1),
			...(Number.isFinite(result.width) ? { width: result.width } : {}),
			...(Number.isFinite(result.height) ? { height: result.height } : {}),
		},
	};
};

const deleteUploadedMedia = async (media) => {
	if (!media?.publicId || !media.resourceType) return;

	try {
		await cloudinary.uploader.destroy(media.publicId, {
			resource_type: media.resourceType,
			invalidate: true,
		});
	} catch (error) {
		console.error("Cloudinary cleanup failed:", error.message);
	}
};

module.exports = {
	deleteUploadedMedia,
	uploadMedia,
};
