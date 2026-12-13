import {
  useEffect,
  useRef,
  useState,
} from "react";

import useChat from "../../hooks/useChat";
import { uploadMedia } from "../../services/api";
import socket from "../../services/socket";
import { SOCKET_EVENTS } from "../../constants/socketEvents";

const ALLOWED_FILE_MIMES = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  gif: ["image/gif"],
  pdf: ["application/pdf"],
  txt: ["text/plain"],
  zip: ["application/zip", "application/x-zip-compressed"],
  doc: ["application/msword"],
  xls: ["application/vnd.ms-excel"],
  ppt: ["application/vnd.ms-powerpoint"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
};

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

const formatFileSize = (bytes) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const requestUploadCapability = () => new Promise((resolve, reject) => {
  const timeout = window.setTimeout(() => {
    reject(new Error("Upload permission request timed out"));
  }, 5000);

  socket.emit(SOCKET_EVENTS.REQUEST_MEDIA_UPLOAD, (response) => {
    window.clearTimeout(timeout);
    if (!response?.success) {
      reject(new Error(response?.message || "Unable to prepare upload"));
      return;
    }
    resolve(response);
  });
});

const MessageInput = ({ connected }) => {
  const [content, setContent] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);
  const { addMessage } = useChat();

  const stopTyping = () => {
    clearTimeout(typingTimeoutRef.current);

    if (isTypingRef.current && socket.connected) {
      socket.emit("typing-stop");
    }

    isTypingRef.current = false;
  };

  const clearPendingFile = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setPendingFile(null);
    setUploadError("");
  };

  const handleFileSelection = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    const allowedMimes = ALLOWED_FILE_MIMES[extension];
    if (!allowedMimes || (file.type && !allowedMimes.includes(file.type))) {
      setUploadError("Unsupported file type");
      return;
    }

    if (file.size === 0) {
      setUploadError("Empty files cannot be uploaded");
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const isImage = IMAGE_EXTENSIONS.has(extension);
    const previewUrl = isImage ? URL.createObjectURL(file) : null;
    previewUrlRef.current = previewUrl;
    setPendingFile({ file, previewUrl, isImage });
    setUploadError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const message = content.trim();

    if (uploading || !connected) return;

    if (pendingFile) {
      setUploading(true);
      setUploadError("");

      try {
        const capability = await requestUploadCapability();
        const maxBytes = pendingFile.isImage
          ? capability.maxImageSizeBytes
          : capability.maxFileSizeBytes;

        if (pendingFile.file.size > maxBytes) {
          throw new Error("File is too large");
        }

        const uploadedMessage = await uploadMedia(
          pendingFile.file,
          capability.token,
          message
        );
        addMessage(uploadedMessage);
        clearPendingFile();
        setContent("");
        stopTyping();
      } catch (error) {
        setUploadError(error.message || "Upload failed");
      } finally {
        setUploading(false);
      }

      return;
    }

    if (!message) return;

    socket.emit("send-message", {
      content: message,
      type: "text",
    });

    setContent("");
    stopTyping();
  };

  const handleChange = (event) => {
    const value = event.target.value;
    setContent(value);

    if (!value.trim() || !connected) {
      stopTyping();
      return;
    }

    if (!isTypingRef.current) {
      socket.emit("typing-start");
      isTypingRef.current = true;
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 800);
  };

  useEffect(() => () => {
    stopTyping();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
  }, []);

  return (
    <form className="message-input-container" onSubmit={handleSubmit}>
      {pendingFile && (
        <div className="media-pending-preview">
          {pendingFile.previewUrl ? (
            <img
              className="media-pending-thumbnail"
              src={pendingFile.previewUrl}
              alt={`Preview of ${pendingFile.file.name}`}
            />
          ) : (
            <span className="media-pending-file-icon" aria-hidden="true">FILE</span>
          )}
          <div className="media-pending-details">
            <span className="media-pending-name">{pendingFile.file.name}</span>
            <span className="media-pending-size">{formatFileSize(pendingFile.file.size)}</span>
          </div>
          <button
            type="button"
            className="media-remove-button"
            onClick={clearPendingFile}
            aria-label="Remove selected file"
            disabled={uploading}
          >
            ×
          </button>
        </div>
      )}

      <div className="message-compose-row">
        <input
          ref={fileInputRef}
          className="media-file-input"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip"
          onChange={handleFileSelection}
          aria-label="Choose an image or file"
          disabled={!connected || uploading}
        />
        <button
          type="button"
          className="attach-file-button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach image or file"
          title="Attach image or file"
          disabled={!connected || uploading}
        >
          +
        </button>
        <textarea
          value={content}
          onChange={handleChange}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={pendingFile ? "Add a caption (optional)" : "Type a message..."}
          maxLength={2000}
          autoComplete="off"
          aria-label="Type a message"
          disabled={!connected || uploading}
          rows={1}
        />
        <button
          type="submit"
          disabled={(!content.trim() && !pendingFile) || !connected || uploading}
          aria-label={uploading ? "Uploading media" : "Send message"}
        >
          ↑
        </button>
      </div>
      {uploadError && <p className="media-upload-error" role="alert">{uploadError}</p>}
    </form>
  );
};

export default MessageInput;