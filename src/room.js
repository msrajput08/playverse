import { origin } from "./catalog";
import { service, vercel } from "./hosts";
import { api } from "./ui";

// HTTPS commits remain server-authoritative. Only a signed post-commit
// packet can be forwarded on the socket. No move is retried here.
export function openRoom(game, status, receive) {
  if (import.meta.env.PORTAL) return;
  if (![origin, service, vercel].includes(location.origin) || !window.WebSocket)
    return;
  let socket,
    closed = false,
    retry = 0,
    timer,
    heartbeat,
    deadline,
    renew,
    ready = false;
  const controller = new AbortController();
  function reset() {
    clearInterval(heartbeat);
    clearTimeout(deadline);
    clearTimeout(renew);
    if (ready && !closed) status(false);
    ready = false;
    if (socket) {
      socket.onmessage = socket.onclose = socket.onerror = null;
      socket.close();
      socket = null;
    }
    if (!closed) {
      clearTimeout(timer);
      timer = setTimeout(
        connect,
        Math.min(60000, 2000 * 2 ** Math.min(5, retry++)),
      );
    }
  }
  async function connect() {
    try {
      const { ticket } = await api(
        "room",
        { game, after: true },
        controller.signal,
      );
      if (closed || !ticket) return;
      const connection = (socket = new WebSocket(
        origin.replace("https:", "wss:") + "/api/room",
        ["chess.v1", ticket],
      ));
      deadline = setTimeout(reset, 5000);
      connection.onmessage = (e) => {
        if (connection !== socket || closed) return;
        if (e.data === "pong") {
          clearTimeout(deadline);
          return;
        }
        let msg;
        try {
          msg = JSON.parse(e.data);
        } catch {
          return reset();
        }
        if (typeof msg.both === "boolean") {
          clearTimeout(deadline);
          if (ready !== msg.both) status(msg.both);
          ready = msg.both;
          retry = 0;
        } else if (msg.state) receive(msg.state);
      };
      connection.onclose = connection.onerror = reset;
      heartbeat = setInterval(() => {
        if (connection.readyState !== 1) return reset();
        clearTimeout(deadline);
        deadline = setTimeout(reset, 4500);
        connection.send("ping");
      }, 10000);
      renew = setTimeout(reset, 27 * 60000);
    } catch (err) {
      if (!closed && err.status !== 409) reset();
    }
  }
  connect();
  return {
    get ready() {
      return ready;
    },
    forward(packet) {
      if (!packet || socket?.readyState !== 1) return;
      try {
        socket.send(packet);
      } catch {
        reset();
      }
    },
    close() {
      closed = true;
      controller.abort();
      clearTimeout(timer);
      reset();
    },
  };
}
