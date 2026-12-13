import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center px-6">
      <div className="text-center">
        <div className="mb-4 text-7xl font-bold text-zinc-700">
          404
        </div>

        <h1 className="mb-3 text-2xl font-semibold">
          Page Not Found
        </h1>

        <p className="mb-6 text-zinc-400">
          The page you're looking for doesn't exist.
        </p>

        <Link
          to="/"
          className="inline-flex rounded-xl bg-white px-5 py-3 font-medium text-black transition hover:bg-zinc-200"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;