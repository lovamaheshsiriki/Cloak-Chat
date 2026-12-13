import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";

const About = () => {
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Navbar />
      <main className="mx-auto flex min-h-[calc(100vh-76px)] max-w-4xl items-center justify-center px-6 py-12">
        <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 shadow-2xl">
          <h1 className="mb-4 text-3xl font-bold">
            About CloakChat
          </h1>

          <p className="mb-4 text-zinc-400">
            CloakChat is an anonymous real-time chat application
            designed for temporary conversations without requiring
            you to reveal your identity.
          </p>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h2 className="mb-2 font-semibold">
                Anonymous
              </h2>
              <p className="text-sm text-zinc-500">
                Chat without exposing your personal identity.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h2 className="mb-2 font-semibold">
                Temporary
              </h2>
              <p className="text-sm text-zinc-500">
                Rooms are designed for temporary conversations.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h2 className="mb-2 font-semibold">
                Real-time
              </h2>
              <p className="text-sm text-zinc-500">
                Messages are delivered instantly using Socket.IO.
              </p>
            </div>
          </div>
          <Link className="about-home-link" to="/">
            Back to CloakChat
          </Link>
        </div>
      </main>
    </div>
  );
};

export default About;