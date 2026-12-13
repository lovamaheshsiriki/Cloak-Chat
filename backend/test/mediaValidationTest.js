const assert = require("node:assert/strict");
const test = require("node:test");

const {
  sanitizeFileName,
  validateMediaFile,
} = require("../src/validators/mediaValidator");
const {
  UPLOAD_WINDOW_MS,
  allowUploadRequest,
  clearSocketUploadLimit,
  issueCapability,
} = require("../src/services/mediaCapabilityService");

const pngBytes = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aSm0AAAAASUVORK5CYII=",
  "base64"
);

test("validates image signatures and UTF-8 text contents", async () => {
  const image = await validateMediaFile({
    originalname: "tiny.png",
    mimetype: "image/png",
    buffer: pngBytes,
    size: pngBytes.length,
  });
  assert.equal(image.category, "image");
  assert.equal(image.mimeType, "image/png");

  const genericMimeImage = await validateMediaFile({
    originalname: "tiny.png",
    mimetype: "application/octet-stream",
    buffer: pngBytes,
    size: pngBytes.length,
  });
  assert.equal(genericMimeImage.category, "image");

  const textBuffer = Buffer.from("hello\n", "utf8");
  const text = await validateMediaFile({
    originalname: "note.txt",
    mimetype: "text/plain",
    buffer: textBuffer,
    size: textBuffer.length,
  });
  assert.equal(text.category, "file");
});

test("rejects spoofed MIME, invalid signatures, binary text, and executables", async () => {
  const fakeImage = Buffer.from("not an image", "utf8");
  await assert.rejects(
    validateMediaFile({
      originalname: "photo.jpg",
      mimetype: "image/jpeg",
      buffer: fakeImage,
      size: fakeImage.length,
    }),
    /Invalid image file/
  );

  await assert.rejects(
    validateMediaFile({
      originalname: "renamed.png",
      mimetype: "image/png",
      buffer: Buffer.from("MZ executable"),
      size: 13,
    }),
    /Invalid image file/
  );

  const binaryText = Buffer.from([0x68, 0x00, 0x69]);
  await assert.rejects(
    validateMediaFile({
      originalname: "note.txt",
      mimetype: "text/plain",
      buffer: binaryText,
      size: binaryText.length,
    }),
    /Invalid text file/
  );

  const executable = Buffer.from("MZ");
  await assert.rejects(
    validateMediaFile({
      originalname: "run.exe",
      mimetype: "application/octet-stream",
      buffer: executable,
      size: executable.length,
    }),
    /Unsupported file type/
  );
});

test("enforces configured size limits and sanitizes client filenames", async () => {
  const previousLimit = process.env.MAX_IMAGE_SIZE_MB;
  process.env.MAX_IMAGE_SIZE_MB = "1";
  const oversizedImage = Buffer.alloc(1024 * 1024 + 1);
  pngBytes.copy(oversizedImage);

  try {
    await assert.rejects(
      validateMediaFile({
        originalname: "large.png",
        mimetype: "image/png",
        buffer: oversizedImage,
        size: oversizedImage.length,
      }),
      /File is too large/
    );
  } finally {
    if (previousLimit === undefined) delete process.env.MAX_IMAGE_SIZE_MB;
    else process.env.MAX_IMAGE_SIZE_MB = previousLimit;
  }

  assert.equal(sanitizeFileName("../../private/../photo.png"), "photo.png");
});

test("limits upload capability requests to five per minute per socket", () => {
  const socketId = "media-rate-limit-test";
  clearSocketUploadLimit(socketId);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(allowUploadRequest(socketId, 1000 + attempt), true);
  }

  assert.equal(allowUploadRequest(socketId, 1005), false);
  assert.equal(allowUploadRequest(socketId, 1000 + UPLOAD_WINDOW_MS), true);
  clearSocketUploadLimit(socketId);
});

test("does not issue upload permission to a socket outside a room", () => {
  assert.throws(
    () => issueCapability({
      id: "unjoined-socket",
      connected: true,
      data: {},
      rooms: new Set(["unjoined-socket"]),
    }),
    /not connected to a room/
  );
});