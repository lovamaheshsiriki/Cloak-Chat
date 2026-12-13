import {
  useEffect,
  useState,
} from "react";

import {
  getRoomMessages,
} from "../../services/api";

import useRoom from "../../hooks/useRoom";
import useChat from "../../hooks/useChat";
import useSocket from "../../hooks/useSocket";

import RoomHeader from "../room/RoomHeader";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import TypingIndicator from "./TypingIndicator";
import Toast from "../common/Toast";

const ChatWindow = () => {
  const {
    roomCode,
    userId,
    roomError,
  } = useRoom();

  const {
    setInitialMessages,
    clearMessages,
    chatError,
    clearChatError,
  } = useChat();
  const { socket, connected } = useSocket();

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  /*
   * Connect socket and join room
   */
  useEffect(() => {
    if (!roomCode || !userId || !connected) {
      return;
    }

    socket.emit("join-room", { roomCode, userId });
  }, [roomCode, userId, connected, socket]);

  /*
   * Load previous messages
   */
  useEffect(() => {
    if (!roomCode) {
      return;
    }

    let cancelled = false;

    const loadMessages = async () => {
      try {
        setLoading(true);
        setError(null);
        clearMessages();

        const messages =
          await getRoomMessages(roomCode);

        if (!cancelled) {
          setInitialMessages(messages);
        }
      } catch (err) {
        console.error(
          "Failed to load messages:",
          err
        );

        if (!cancelled) {
          setError(
            "Unable to load previous messages."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadMessages();

    return () => {
      cancelled = true;
    };
  }, [roomCode, clearMessages, setInitialMessages]);

  if (!roomCode || !userId) {
    return (
      <div className="chat-page">
        <div className="chat-error-state">
          <h2>Room session not found</h2>

          <p>
            Please create or join a room again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <RoomHeader connected={connected} />

      <main className="chat-main">
        {!connected && (
          <div className="chat-error-banner" role="status">
            Connection lost. Reconnecting...
          </div>
        )}

        {roomError && (
          <div className="chat-error-banner">
            {roomError}
          </div>
        )}

        {error && (
          <div className="chat-error-banner">
            {error}
          </div>
        )}

        <div className="chat-messages">
          {loading ? (
            <div className="chat-loading">
              <div className="loader"></div>

              <p>
                Loading conversation...
              </p>
            </div>
          ) : (
            <MessageList />
          )}
        </div>

        <TypingIndicator />

        <MessageInput connected={connected} />
      </main>

      {chatError && (
        <Toast message={chatError} onDismiss={clearChatError} />
      )}
    </div>
  );
};

export default ChatWindow;