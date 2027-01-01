import { useState, useEffect, useRef, useLayoutEffect } from "react";
import {
  MessageCircle,
  Flag,
  Send,
  ChevronDown,
  VolumeX,
  Volume2,
} from "lucide-react";
import { t, lang } from "./locale";
import { read, save } from "./tools";
import { replies } from "./chatState";
import { MatchSheet } from "./MatchActions";
import { api } from "./ui";

const time = new Intl.DateTimeFormat(lang, {
  hour: "2-digit",
  minute: "2-digit",
});
export default function Chat({ game, notify, room, compact, sheet, setSheet }) {
  const [mute, M] = useState(() => read("mute-" + game.id, false)),
    [value, V] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [cooldown, Cool] = useState(false),
    [reported, R] = useState([]),
    [expanded, expand] = useState(false),
    [seen, Seen] = useState(null),
    [pinned, Pin] = useState(true),
    [visible, Visible] = useState(!document.hidden),
    log = useRef();
  const open = compact ? sheet === "chat" : expanded;
  function toggle(next) {
    if (compact) setSheet(next ? "chat" : null);
    else expand(next);
    Pin(true);
  }
  const chats = game.chat || [];
  const last = chats.at(-1);
  const unread = mute
    ? 0
    : chats
        .slice(chats.findIndex((c) => c.id === seen) + 1)
        .filter((c) => c.color !== game.color).length;
  useEffect(() => {
    const visibility = () => Visible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useLayoutEffect(() => {
    if (mute || (open && visible && pinned)) {
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
      Seen(last?.id);
    }
  }, [last?.id, mute, open, visible, pinned]);
  useEffect(() => {
    if (!cooldown) return;
    const id = setTimeout(() => Cool(false), 2050);
    return () => clearTimeout(id);
  }, [cooldown]);
  async function send(quick) {
    if (busy || cooldown || (!quick && !value.trim())) return;
    B(true);
    E("");
    const draft = value;
    try {
      const r = await api("chat", {
        game: game.id,
        stream: !!room?.ready,
        text: quick || draft,
        quick: !!quick,
      });
      room?.forward(r.packet);
      notify(r.chat);
      if (!quick) V((v) => (v === draft ? "" : v));
      Pin(true);
      Cool(true);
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
    Pin(true);
    E("");
  }
  const contents = (
    <>
      <div className="split">
        <small>
          {t("Keep personal details private.")}{" "}
          {t("Last 20 messages saved. Reports go to review.")}
        </small>
        <button onClick={() => silence(!mute)}>
          {mute ? <Volume2 /> : <VolumeX />}
          {t(mute ? "Unmute" : "Mute")}
        </button>
      </div>
      {!mute && (
        <>
          <div
            className="chatlog"
            role="log"
            aria-label={t("Chat")}
            ref={log}
            onScroll={(e) => {
              const box = e.currentTarget;
              Pin(box.scrollHeight - box.scrollTop - box.clientHeight < 12);
            }}
          >
            {chats.map((c) => (
              <div
                className={"chatline" + (c.color === game.color ? " own" : "")}
                key={c.id}
              >
                <div className="bubble">
                  <div>
                    <b>{t(c.color === game.color ? "You" : "Opponent")}</b>
                    <time dateTime={new Date(c.time).toISOString()}>
                      {time.format(c.time)}
                    </time>
                  </div>
                  <bdi>
                    {c.quick && replies.includes(c.text) ? t(c.text) : c.text}
                  </bdi>
                </div>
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
          {!pinned && !!unread && (
            <button className="toLatest" onClick={() => Pin(true)}>
              {t("New messages")} · {unread}
              <ChevronDown />
            </button>
          )}
          {!game.result && (
            <>
              <div className="replies">
                {replies.map((text) => (
                  <button
                    key={text}
                    disabled={busy || cooldown}
                    onClick={() => send(text)}
                  >
                    {t(text)}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <input
                  dir="auto"
                  autoComplete="off"
                  placeholder={t("Message")}
                  aria-label={t("Chat")}
                  maxLength={160}
                  value={value}
                  onChange={(e) => V(e.target.value)}
                />
                <button
                  className="primary"
                  aria-label={t("Send")}
                  disabled={busy || cooldown || !value.trim()}
                >
                  <Send />
                </button>
              </form>
              {value.length >= 120 && <small>{value.length}/160</small>}
            </>
          )}
        </>
      )}
      {reported.length > 0 && <small role="status">{t("Reported")}</small>}
      {error && <p role="alert">{error}</p>}
    </>
  );
  return (
    <details className="chat" open={open}>
      <summary
        onClick={(e) => {
          e.preventDefault();
          toggle(!open);
        }}
        aria-expanded={open}
      >
        {mute ? <VolumeX /> : <MessageCircle />}
        <span>{t("Chat")}</span>
        {!!unread && (
          <span
            className="unread"
            role="status"
            aria-label={t("New messages") + " " + unread}
          >
            {unread}
          </span>
        )}
        <ChevronDown className="chevron" />
      </summary>
      {compact
        ? open && (
            <MatchSheet title={t("Chat")} close={() => toggle(false)}>
              {contents}
            </MatchSheet>
          )
        : contents}
    </details>
  );
}
