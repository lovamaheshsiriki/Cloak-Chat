import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import socket from "../services/socket";

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState(null);
  const [chatError, setChatError] = useState("");

  const addMessage = useCallback((message) => {
    if (!message) {
      return;
    }

    setMessages((previous) => {
      if (message._id && previous.some((item) => item._id === message._id)) {
        return previous;
      }

      return [...previous, message];
    });
  }, []);

  const setInitialMessages = useCallback((initialMessages) => {
    const incoming = Array.isArray(initialMessages)
      ? initialMessages
      : [];

    setMessages((previous) => {
      const byId = new Map();

      for (const message of [...incoming, ...previous]) {
        const key = message?._id || `${message?.senderId}:${message?.createdAt}:${message?.content}`;

        if (!byId.has(key)) {
          byId.set(key, message);
        }
      }

      return [...byId.values()];
    });
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setTypingUser(null);
    setChatError("");
  }, []);

  const clearChatError = useCallback(() => {
    setChatError("");
  }, []);

  useEffect(() => {
    const handleNewMessage = (message) => {
      addMessage(message);
    };

    const handleUserTyping = (data) => {
      if (data?.userId) {
        setTypingUser(data.userId);
      }
    };

    const handleUserStoppedTyping = () => {
      setTypingUser(null);
    };

    const handleChatError = (data) => {
      setChatError(data?.message || "Message could not be sent.");
    };

    socket.on(
      "new-message",
      handleNewMessage
    );

    socket.on(
      "user-typing",
      handleUserTyping
    );

    socket.on(
      "user-stopped-typing",
      handleUserStoppedTyping
    );
    socket.on("chat-error", handleChatError);

    return () => {
      socket.off(
        "new-message",
        handleNewMessage
      );

      socket.off(
        "user-typing",
        handleUserTyping
      );

      socket.off(
        "user-stopped-typing",
        handleUserStoppedTyping
      );
      socket.off("chat-error", handleChatError);
    };
  }, [addMessage]);

  const value = useMemo(() => ({
    messages,
    typingUser,
    chatError,
    addMessage,
    setInitialMessages,
    clearMessages,
    setTypingUser,
    clearChatError,
  }), [
    messages,
    typingUser,
    chatError,
    addMessage,
    setInitialMessages,
    clearMessages,
    clearChatError,
  ]);

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};

export default ChatContext;