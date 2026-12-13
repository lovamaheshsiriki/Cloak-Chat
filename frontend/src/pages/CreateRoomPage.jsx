import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createRoom,
  getOrCreateAnonymousUser,
} from "../services/api";
import useRoom from "../hooks/useRoom";
import Button from "../components/common/Button";

function CreateRoomPage() {
  const navigate = useNavigate();
  const { enterRoom } = useRoom();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreateRoom = async () => {
    try {
      setLoading(true);
      setError("");

      await getOrCreateAnonymousUser();

      const room = await createRoom();

      enterRoom(room);

      navigate(`/chat/${room.roomCode}`);
    } catch (error) {
      console.error(error);
      setError("Unable to create room. Please try again.");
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

          <h1 className="form-title">Create a room</h1>

          <p className="form-description">
            Start an anonymous temporary conversation.
          </p>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <Button
            type="button"
            onClick={handleCreateRoom}
            loading={loading}
            className="form-button"
          >
            {loading ? "Creating room..." : "Create room →"}
          </Button>

          <p className="form-footnote">
            No signup. No username. This room stays active while people are using it.
          </p>
        </section>
      </div>
    </main>
  );
}

export default CreateRoomPage;