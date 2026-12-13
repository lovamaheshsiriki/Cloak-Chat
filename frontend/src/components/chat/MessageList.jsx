import { useEffect, useRef } from "react";

import useChat from "../../hooks/useChat";
import useRoom from "../../hooks/useRoom";

import MessageBubble from "./MessageBubble";

const MessageList = () => {
  const { messages } = useChat();
  const { userId } = useRoom();

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  if (!messages.length) {
    return (
      <div className="empty-chat">
        <div className="empty-chat-icon">
          💬
        </div>

        <h2>No messages yet</h2>

        <p>
          Start the conversation.
        </p>
      </div>
    );
  }

  return (
    <div className="message-list">
      {messages.map((message) => (
        <MessageBubble
          key={message._id}
          message={message}
          isOwn={
            message.senderId === userId
          }
        />
      ))}

      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;