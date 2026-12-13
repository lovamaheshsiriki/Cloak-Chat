import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  joinRoom,
  getOrCreateAnonymousUser,
} from "../services/api";
import useRoom from "../hooks/useRoom";
import Button from "../components/common/Button";
import {
  isValidRoomCode,
  normalizeRoomCode,
} from "../utils/validators";

function JoinRoomPage() {
  const navigate = useNavigate();
  const { enterRoom } = useRoom();

  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async () => {
    if (!isValidRoomCode(roomCode)) {
      setError("Enter a valid six-character room code.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await getOrCreateAnonymousUser();

      const room = await joinRoom(roomCode);

      enterRoom(room);

      navigate(`/chat/${room.roomCode}`);
    } catch (error) {
      console.error(error);
      setError(
        error.status === 404
          ? "Room not found or already closed."
          : "Unable to join room. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-container">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="back-link"
        >
          ← Back
        </button>

        <section className="form-card">
          <div className="form-logo" aria-hidden="true">
            C
          </div>

          <h1 className="form-title">Join a room</h1>

          <p className="form-description">
            Enter the six-character room code.
          </p>

          {error && (
            <div id="room-code-error" className="form-error" role="alert">
              {error}
            </div>
          )}

          <label className="form-label" htmlFor="room-code">
            Room code
          </label>
          <input
            id="room-code"
            value={roomCode}
            onChange={(event) => {
              setRoomCode(normalizeRoomCode(event.target.value));
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleJoin();
              }
            }}
            maxLength={6}
            placeholder="ABC123"
            className="form-input room-code-input"
            aria-label="Six-character room code"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "room-code-error" : undefined}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck="false"
          />

          <Button
            type="button"
            onClick={handleJoin}
            loading={loading}
            className="form-button"
          >
            {loading ? "Joining..." : "Join room →"}
          </Button>

          <p className="form-footnote">
            Ask someone for their room code.
          </p>
        </section>
      </div>
    </main>
  );
}

export default JoinRoomPage;