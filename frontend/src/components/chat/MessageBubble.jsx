import formatTime from "../../utils/formatTime";

const MessageBubble = ({
  message,
  isOwn,
}) => {
  const media = message.media;
  const hasImage = message.type === "image" && typeof media?.url === "string";
  const hasFile = message.type === "file" && typeof media?.url === "string";
  const fileName = media?.fileName || message.content;
  const formattedSize = typeof media?.fileSize === "number"
    ? media.fileSize < 1024
      ? `${media.fileSize} B`
      : media.fileSize < 1024 * 1024
        ? `${Math.round(media.fileSize / 1024)} KB`
        : `${(media.fileSize / (1024 * 1024)).toFixed(1)} MB`
    : "";

  return (
    <div
      className={`message-row ${
        isOwn ? "message-row-own" : ""
      }`}
    >
      <div
        className={`message-bubble ${
          isOwn
            ? "message-bubble-own"
            : "message-bubble-other"
        }`}
      >
        {!isOwn && (
          <div className="message-sender">
            Anonymous
          </div>
        )}

        {hasImage && (
          <a
            className="media-image-link"
            href={media.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Open image ${fileName}`}
          >
            <img
              className="media-message-image"
              src={media.url}
              alt={fileName}
              loading="lazy"
            />
          </a>
        )}

        {hasFile && (
          <a
            className="media-file-card"
            href={media.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Open ${fileName}`}
          >
            <span className="media-file-icon" aria-hidden="true">FILE</span>
            <span className="media-file-details">
              <strong>{fileName}</strong>
              {formattedSize && <small>{formattedSize}</small>}
            </span>
            <span className="media-file-open" aria-hidden="true">Open ↗</span>
          </a>
        )}

        {(!hasImage && !hasFile || message.content !== fileName) && (
          <div className="message-content">{message.content}</div>
        )}

        <div className="message-time">
          {formatTime(message.createdAt)}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;