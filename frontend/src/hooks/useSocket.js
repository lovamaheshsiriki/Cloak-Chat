import { useEffect, useSyncExternalStore } from "react";
import {
  connectSocket,
  disconnectSocket,
  getSocket,
} from "../services/socket";

const socket = getSocket();

const subscribe = (onChange) => {
  socket.on("connect", onChange);
  socket.on("disconnect", onChange);

  return () => {
    socket.off("connect", onChange);
    socket.off("disconnect", onChange);
  };
};

const getSnapshot = () => socket.connected;

const useSocket = () => {
  const connected = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => false
  );

  useEffect(() => {
    connectSocket();
  }, []);

  return {
    socket,
    connected,
    disconnect: disconnectSocket,
  };
};

export default useSocket;