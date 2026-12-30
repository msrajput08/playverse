import { useState, useEffect, useRef } from "react";
import { MessageCircle, Flag, Send } from "lucide-react";
import { t } from "./locale";
import { read, save } from "./tools";
import { api } from "./ui";
export default function Chat({ game, notify }) {
  const [mute, M] = useState(() => read("mute-" + game.id, false)),
    [value, V] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [reported, R] = useState([]),
    log = useRef();
  const chats = game.chat || [];
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chats.length, chats.at(-1)?.id, mute]);
  async function send(e) {
    e.preventDefault();
    if (busy || !value.trim()) return;
    B(true);
    E("");
    try {
      const r = await api("chat", { game: game.id, text: value });
      notify(r.chat);
      V("");
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function report(message) {
    try {
      await api("chat-report", { game: game.id, message });
      R((a) => [...a, message]);
      silence(true);
    } catch (e) {
      E(e.message);
    }
  }
  function silence(v) {
    save("mute-" + game.id, v);
    M(v);
  }
  return (
    <details className="chat">
      <summary>
        <MessageCircle />
        {t("Chat")} · {mute ? "—" : chats.length}
      </summary>
      <div className="split">
        <small>
          {t("Keep personal details private.")}{" "}
          {t("Last 20 messages saved. Reports go to review.")}
        </small>
        <button onClick={() => silence(!mute)}>
          {t(mute ? "Unmute" : "Mute")}
        </button>
      </div>
      {!mute && (
        <>
          <div className="chatlog" role="log" ref={log}>
            {chats.map((c) => (
              <div className="chatline" key={c.id}>
                <span>
                  <b>{t(c.color === game.color ? "You" : "Opponent")}</b>{" "}
                  <bdi>{c.text}</bdi>
                </span>
                {c.color !== game.color && (
                  <button
                    title={t("Report")}
                    aria-label={t("Report")}
                    disabled={reported.includes(c.id)}
                    onClick={() => report(c.id)}
                  >
                    <Flag />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!game.result && (
            <form onSubmit={send}>
              <input
                dir="auto"
                aria-label={t("Chat")}
                maxLength={160}
                value={value}
                disabled={busy}
                onChange={(e) => V(e.target.value)}
              />
              <button
                className="primary"
                aria-label={t("Send")}
                disabled={busy || !value.trim()}
              >
                <Send />
              </button>
            </form>
          )}
        </>
      )}
      {reported.length > 0 && <small role="status">{t("Reported")}</small>}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
