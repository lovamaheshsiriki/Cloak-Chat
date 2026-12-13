import { useState } from "react";
import { useNavigate } from "react-router-dom";

import useRoom from "../../hooks/useRoom";
import useChat from "../../hooks/useChat";
import Button from "../common/Button";
import Modal from "../common/Modal";

const RoomHeader = ({ connected }) => {
  const navigate = useNavigate();
  const [confirmLeave, setConfirmLeave] = useState(false);

  const {
    roomCode,
    onlineCount,
    leaveRoom,
  } = useRoom();
  const { clearMessages } = useChat();

  const handleLeave = () => {
    leaveRoom();
    clearMessages();
    navigate("/");
  };

  return (
    <header className="room-header">
      <div className="room-brand">
        <div className="room-logo">
          C
        </div>

        <div>
          <h1>CloakChat</h1>

          <p>
            Room{" "}
            <strong>
              {roomCode || "------"}
            </strong>
          </p>
        </div>
      </div>

      <div className="room-actions">
        <div className={`online-status ${connected ? "is-online" : "is-offline"}`}>
          <span className="online-dot" aria-hidden="true"></span>

          <span>{connected ? `${onlineCount} online` : "Reconnecting"}</span>
        </div>

        <button
          type="button"
          className="leave-button"
          onClick={() => setConfirmLeave(true)}
          aria-label="Leave room"
        >
          Leave
        </button>
      </div>

      <Modal
        open={confirmLeave}
        title="Leave this room?"
        onClose={() => setConfirmLeave(false)}
        actions={(
          <>
            <Button variant="secondary" onClick={() => setConfirmLeave(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleLeave}>
              Leave room
            </Button>
          </>
        )}
      >
        Your anonymous session will end for this room.
      </Modal>
    </header>
  );
};

export default RoomHeader;