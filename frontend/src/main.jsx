import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App.jsx";
import "./index.css";
import "./App.css";

import { RoomProvider } from "./context/RoomContext.jsx";
import { ChatProvider } from "./context/ChatContext.jsx";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <RoomProvider>
      <ChatProvider>
        <App />
      </ChatProvider>
    </RoomProvider>
  </React.StrictMode>
);