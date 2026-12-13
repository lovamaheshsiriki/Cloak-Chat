import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-page">
      <Navbar />

      {/* =========================
          HERO
      ========================= */}
      <main className="home-container">
        <section className="hero-section">
          {/* LEFT */}
          <div className="hero-content">
            <div className="hero-badge">
              <span className="hero-badge-dot"></span>
              No account required
            </div>

            <h1 className="hero-title">
              CloakChat
              <br />

              <span className="hero-title-muted">
                Talk freely.
                <br />
                Leave no identity behind.
              </span>
            </h1>

            <p className="hero-description">
              Create a temporary chat room and communicate
              anonymously. No account. No permanent identity.
            </p>

            <div className="hero-actions">
              <button
                className="primary-button"
                onClick={() => navigate("/create-room")}
              >
                Create a room
                <span>→</span>
              </button>

              <button
                className="secondary-button"
                onClick={() => navigate("/join-room")}
              >
                Join a room
              </button>
            </div>

            <div className="hero-features">
              <div className="hero-feature">
                <span className="hero-feature-check">✓</span>
                Anonymous
              </div>

              <div className="hero-feature">
                <span className="hero-feature-check">✓</span>
                No signup
              </div>

              <div className="hero-feature">
                <span className="hero-feature-check">✓</span>
                Temporary rooms
              </div>
            </div>
          </div>

          {/* RIGHT CHAT PREVIEW */}
          <div className="chat-preview">
            <div className="chat-preview-header">
              <div>
                <div className="chat-preview-room">
                  Room{" "}
                  <span className="chat-preview-room-code">
                    UHCDPN
                  </span>
                </div>
              </div>

              <div className="chat-preview-status">
                <span className="chat-preview-status-dot"></span>
                Online
              </div>
            </div>

            <div className="chat-preview-body">
              <div className="preview-message">
                <div className="preview-sender">
                  Anonymous
                </div>

                Hey 👋
              </div>

              <div className="preview-message preview-message-own">
                <div className="preview-sender">
                  You
                </div>

                Welcome to CloakChat.
              </div>

              <div className="preview-message">
                <div className="preview-sender">
                  Anonymous
                </div>

                No account needed?
              </div>
            </div>

            <div className="chat-preview-input">
              <input
                className="chat-preview-input-field"
                placeholder="Type a message..."
                disabled
              />

              <button
                className="chat-preview-send"
                disabled
              >
                ↑
              </button>
            </div>
          </div>
        </section>

        {/* =========================
            FEATURES
        ========================= */}
        <section className="features-section">
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">◉</div>

              <h3 className="feature-title">
                Anonymous
              </h3>

              <p className="feature-description">
                No account or personal identity is required.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">⌁</div>

              <h3 className="feature-title">
                Temporary
              </h3>

              <p className="feature-description">
                Rooms disappear after a period of inactivity.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">ϟ</div>

              <h3 className="feature-title">
                Real-time
              </h3>

              <p className="feature-description">
                Messages are delivered instantly using
                real-time communication.
              </p>
            </div>
          </div>
        </section>

        {/* =========================
            FOOTER
        ========================= */}
        <Footer />
      </main>
    </div>
  );
}

export default Home;