import useChat from "../../hooks/useChat";

const TypingIndicator = () => {
  const { typingUser } = useChat();

  if (!typingUser) {
    return null;
  }

  return (
    <div className="typing-indicator">
      <span>Anonymous is typing</span>

      <div className="typing-dots">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
};

export default TypingIndicator;