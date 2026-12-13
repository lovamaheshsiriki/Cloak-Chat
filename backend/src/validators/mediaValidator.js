const path = require("node:path");
const CFB = require("cfb");
const yauzl = require("yauzl");

const IMAGE_FORMATS = new Map([
  [".jpg", { category: "image", mimeType: "image/jpeg" }],
  [".jpeg", { category: "image", mimeType: "image/jpeg" }],
  [".png", { category: "image", mimeType: "image/png" }],
  [".webp", { category: "image", mimeType: "image/webp" }],
  [".gif", { category: "image", mimeType: "image/gif" }],
]);

const FILE_FORMATS = new Map([
  [".pdf", { category: "file", mimeType: "application/pdf" }],
  [".txt", { category: "file", mimeType: "text/plain" }],
  [".zip", { category: "file", mimeType: "application/zip" }],
  [".doc", { category: "file", mimeType: "application/msword" }],
  [".xls", { category: "file", mimeType: "application/vnd.ms-excel" }],
  [".ppt", { category: "file", mimeType: "application/vnd.ms-powerpoint" }],
  [".docx", {
    category: "file",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  }],
  [".xlsx", {
    category: "file",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  }],
  [".pptx", {
    category: "file",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  }],
]);

const MIME_ALIASES = new Map([
  [".zip", new Set(["application/zip", "application/x-zip-compressed"])],
]);

const OFFICE_ARCHIVE_MARKERS = new Map([
  [".docx", "word/document.xml"],
  [".xlsx", "xl/workbook.xml"],
  [".pptx", "ppt/presentation.xml"],
]);

const LEGACY_OFFICE_STREAMS = new Map([
  [".doc", ["worddocument"]],
  [".xls", ["workbook", "book"]],
  [".ppt", ["powerpoint document"]],
]);

const DANGEROUS_ARCHIVE_ENTRY = /\.(?:exe|bat|cmd|msi|scr|com|dll|ps1|sh|jar|js|vbs|vbe|wsf|hta|php|py|rb)$/i;

const parsePositiveMb = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const getMediaLimits = () => ({
  imageBytes: parsePositiveMb(process.env.MAX_IMAGE_SIZE_MB, 10) * 1024 * 1024,
  fileBytes: parsePositiveMb(process.env.MAX_FILE_SIZE_MB, 25) * 1024 * 1024,
});

const sanitizeFileName = (fileName) => {
  const baseName = path.basename(String(fileName || "").replace(/\\/g, "/"));
  const sanitized = baseName
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 140);

  return sanitized || "shared-file";
};

const validateTextBuffer = (buffer) => {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text);
  } catch {
    return false;
  }
};

const inspectZipEntries = (buffer) =>
  new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, decodeStrings: true, strictFileNames: true },
      (error, zipFile) => {
        if (error || !zipFile) {
          reject(new Error("Invalid archive file"));
          return;
        }

        const names = [];
        let entryCount = 0;
        let settled = false;
        const fail = () => {
          if (settled) return;
          settled = true;
          zipFile.close();
          reject(new Error("Invalid archive file"));
        };

        zipFile.on("error", fail);
        zipFile.on("entry", (entry) => {
          entryCount += 1;
          const normalizedName = entry.fileName.replace(/\\/g, "/");

          if (
            entryCount > 5000 ||
            normalizedName.startsWith("/") ||
            normalizedName.split("/").includes("..") ||
            DANGEROUS_ARCHIVE_ENTRY.test(normalizedName)
          ) {
            fail();
            return;
          }

          names.push(normalizedName.toLowerCase());
          zipFile.readEntry();
        });
        zipFile.on("end", () => {
          if (settled) return;
          settled = true;
          resolve(names);
        });

        zipFile.readEntry();
      }
    );
  });

const hasLegacyOfficeSignature = (buffer, extension) => {
  const cfbSignature = Buffer.from("d0cf11e0a1b11ae1", "hex");
  if (!buffer.subarray(0, cfbSignature.length).equals(cfbSignature)) return false;

  try {
    const compoundFile = CFB.read(buffer, { type: "buffer" });
    const streamNames = compoundFile.FileIndex.map((entry) =>
      String(entry.name || "").toLowerCase()
    );
    return LEGACY_OFFICE_STREAMS.get(extension).some((name) => streamNames.includes(name));
  } catch {
    return false;
  }
};

const validateMediaFile = async (file) => {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new Error("Choose a file to upload");
  }

  const { imageBytes, fileBytes } = getMediaLimits();
  const fileName = sanitizeFileName(file.originalname);
  const extension = path.extname(fileName).toLowerCase();
  const format = IMAGE_FORMATS.get(extension) || FILE_FORMATS.get(extension);

  if (!format) throw new Error("Unsupported file type");

  const maxBytes = format.category === "image" ? imageBytes : fileBytes;
  if (file.buffer.length > maxBytes) throw new Error("File is too large");
  if (file.size !== file.buffer.length) throw new Error("Invalid file");

  const declaredMimeType = String(file.mimetype || "").toLowerCase();
  const allowedMimeTypes = MIME_ALIASES.get(extension) || new Set([format.mimeType]);
  if (
    declaredMimeType &&
    declaredMimeType !== "application/octet-stream" &&
    !allowedMimeTypes.has(declaredMimeType)
  ) {
    throw new Error("File type does not match its content");
  }

  const fileType = await import("file-type");
  const detected = await fileType.fileTypeFromBuffer(file.buffer);

  if (format.category === "image") {
    if (!detected || detected.mime !== format.mimeType) {
      throw new Error("Invalid image file");
    }
  } else if (extension === ".txt") {
    if (!validateTextBuffer(file.buffer)) throw new Error("Invalid text file");
  } else if (extension === ".zip" || OFFICE_ARCHIVE_MARKERS.has(extension)) {
    if (!detected || detected.mime !== "application/zip") {
      throw new Error("Invalid archive file");
    }

    const entries = await inspectZipEntries(file.buffer);
    const marker = OFFICE_ARCHIVE_MARKERS.get(extension);
    if (marker && (!entries.includes("[content_types].xml") || !entries.includes(marker))) {
      throw new Error("File type does not match its content");
    }
  } else if (LEGACY_OFFICE_STREAMS.has(extension)) {
    if (!hasLegacyOfficeSignature(file.buffer, extension)) {
      throw new Error("File type does not match its content");
    }
  } else if (!detected || detected.mime !== format.mimeType) {
    throw new Error("File type does not match its content");
  }

  return {
    category: format.category,
    extension,
    fileName,
    fileSize: file.buffer.length,
    mimeType: format.mimeType,
  };
};

module.exports = {
  getMediaLimits,
  sanitizeFileName,
  validateMediaFile,
};