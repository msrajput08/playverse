import { onVercel } from "./frontend";
import { standalone } from "./surface";
import { t, liveSite, remote } from "./locale";
import { useState, useEffect, useRef } from "react";
import { Review } from "./Review";
import { Piece } from "./Board";
import {
  Bot,
  UserRound,
  Undo2,
  Download,
  Lightbulb,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  GitFork,
  Palette,
  X,
} from "lucide-react";
export function Seat({
  label,
  side,
  kind,
  history = [],
  hot,
  clock,
  check,
  thinking,
  style,
  rating,
}) {
  const captured = history.filter((m) => m.color === side && m.captured);
  const lead = history.reduce(
    (a, m) =>
      a +
      (m.color === side ? 1 : -1) *
        ({ q: 9, r: 5, p: 1, n: 3, b: 3 }[m.captured] || 0),
    0,
  );
  return (
    <div className={"seat " + (hot ? "hot" : "")}>
      <div className={"portrait " + side}>
        {kind === "bot" ? <Bot /> : <UserRound />}
        <i />
      </div>
      <strong>
        {label}
        {check && hot && clock !== undefined ? (
          <small role="status" className="checkLabel">
            {t("Check")}
          </small>
        ) : (
          rating && <small>{rating}</small>
        )}
      </strong>
      <span className="taken">
        {captured.map((m, i) => (
          <Piece
            key={i}
            type={m.captured}
            color={side === "b" ? "w" : "b"}
            style={style}
          />
        ))}
        {lead > 0 && <small>+{lead}</small>}
      </span>
      {clock !== undefined ? (
        <em className="clock">{clock}</em>
      ) : (
        hot && (
          <em className={check ? "checkLabel" : undefined} role="status">
            {check ? t("Check") : thinking ? t("Thinking…") : t("To move")}
          </em>
        )
      )}
    </div>
  );
}
export function Frame({ children, title, close }) {
  const dialog = useRef(null);
  useEffect(() => {
    const active = document.activeElement;
    const panel = dialog.current;
    panel.querySelector("button")?.focus({ preventScroll: true });
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function trap(e) {
      if (e.key !== "Tab") return;
      const targets = Array.from(
        panel.querySelectorAll("button:not([disabled]),a[href],input,textarea"),
      );
      const edge = e.shiftKey ? 0 : targets.length - 1;
      if (document.activeElement === targets[edge]) {
        e.preventDefault();
        targets[e.shiftKey ? targets.length - 1 : 0]?.focus();
      }
    }
    panel.addEventListener("keydown", trap);
    return () => {
      panel.removeEventListener("keydown", trap);
      document.body.style.overflow = prior;
      active?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [close]);
  return (
    <div className="shade" onClick={close}>
      <section
        ref={dialog}
        aria-label={title}
        className="dialog"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="split">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Appearance({ settings, set, close }) {
  return (
    <Frame title={t("Appearance")} close={close}>
      <div className="tabs">
        {[false, true].map((d) => (
          <button
            className={(settings.three !== false) === d ? "active" : ""}
            key={String(d)}
            onClick={() => set({ ...settings, three: d })}
          >
            {d ? t("3D table") : t("2D board")}
          </button>
        ))}
      </div>
      {settings.three !== false && (
        <label className="split">
          {t("Tilt")}{" "}
          <input
            type="range"
            min="20"
            max="40"
            value={settings.tilt ?? 26}
            onChange={(e) => set({ ...settings, tilt: +e.target.value })}
          />
          {settings.tilt ?? 26}°
        </label>
      )}
      <h4>{t("Board")}</h4>
      <div className="tiles">
        {["Grove", "Fjord", "Walnut", "Orchid", "Onyx", "Sand"].map((v, i) => (
          <button
            key={v}
            className={settings.skin === i ? "chosen" : ""}
            onClick={() => set({ ...settings, skin: i })}
          >
            <i className={"swatch skin" + i} />
            {t(v)}
          </button>
        ))}
      </div>
      <h4>{t("Pieces")}</h4>
      <div className="tiles">
        {(settings.three === false
          ? ["Sculpted", "Flat", "Classic"]
          : ["Ebony", "Ocean", "Rosewood"]
        ).map((v, i) => (
          <button
            className={"style" + i + (settings.style === i ? " chosen" : "")}
            key={v}
            onClick={() => set({ ...settings, style: i })}
          >
            <span
              className={
                settings.three === false ? "" : "pieceFinish finish" + i
              }
            >
              <Piece type="n" color="w" style={i} />
              <Piece type="q" color="b" style={i} />
            </span>
            {t(v)}
          </button>
        ))}
      </div>
      <h4>{t("Layout")}</h4>
      <div className="tabs">
        {["Standard", "Left panel", "Focus"].map((v, i) => (
          <button
            key={v}
            className={settings.layout === i ? "active" : ""}
            onClick={() => set({ ...settings, layout: i })}
          >
            {t(v)}
          </button>
        ))}
      </div>
      {["Show coordinates", "Highlight legal moves", "Animate moves"].map(
        (v, i) => (
          <label key={i} className="split">
            {t(v)}
            <input
              type="checkbox"
              checked={!settings["hide" + i]}
              onChange={() =>
                set({ ...settings, ["hide" + i]: !settings["hide" + i] })
              }
            />
          </label>
        ),
      )}
      <label className="split premoveSetting">
        <span>
          {t("Premove")}
          <small>{t("Queue one move during your opponent’s turn.")}</small>
        </span>
        <input
          type="checkbox"
          checked={!!settings.premoves}
          onChange={() => set({ ...settings, premoves: !settings.premoves })}
        />
      </label>
      <button className="primary" onClick={close}>
        {t("Done")}
      </button>
    </Frame>
  );
}
export function History({
  game,
  history,
  pgn,
  review,
  setReview,
  fork,
  finished,
  side,
}) {
  const moves = history ? history.map((m) => m.san) : game.history(),
    n = moves.length,
    where = review ?? n,
    scroll = useRef();
  useEffect(() => {
    if (review === null) scroll.current.scrollTop = scroll.current.scrollHeight;
    else {
      const m = scroll.current.querySelector(".mark");
      scroll.current.scrollTop = m
        ? m.offsetTop - scroll.current.clientHeight / 2
        : 0;
    }
  }, [n, review]);
  function go(at) {
    setReview(at === n ? null : at);
  }
  const number = Number(game.getHeaders().FEN?.split(" ")[5] || 1);
  const firstBlack = game.getHeaders().FEN?.split(" ")[1] === "b";
  const lines = firstBlack ? ["", ...moves] : moves;
  return (
    <div className="history">
      <div className="split">
        <h4>{t("Moves")}</h4>
        <a
          title="Download game"
          href={
            "data:application/x-chess-pgn;charset=utf-8," +
            encodeURIComponent(pgn || game.pgn())
          }
          download="playverse.pgn"
        >
          <Download />
          PGN
        </a>
      </div>
      <div className="moves" ref={scroll}>
        {n === 0 ? (
          <p>{t("Move a piece to begin.")}</p>
        ) : (
          lines.map(
            (m, i) =>
              i % 2 === 0 && (
                <div key={i}>
                  <small>{i / 2 + number}.</small>
                  {[i, i + 1].map(
                    (j) =>
                      lines[j] && (
                        <button
                          className={
                            where === j + 1 - Number(firstBlack) ? "mark" : ""
                          }
                          onClick={() => go(j + 1 - Number(firstBlack))}
                          key={j}
                        >
                          {lines[j]}
                        </button>
                      ),
                  )}
                </div>
              ),
          )
        )}
      </div>
      <div className="transport">
        {[ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight].map(
          (Icon, i) => (
            <button
              key={i}
              disabled={i < 2 ? where === 0 : where === n}
              aria-label={
                ["First position", "Back", "Forward", "Last position"][i]
              }
              onClick={() => go([0, where - 1, where + 1, n][i])}
            >
              <Icon />
            </button>
          ),
        )}
      </div>
      {finished && <Review {...{ history, game, review, setReview, side }} />}
      {review !== null && (
        <div className="row">
          <button onClick={() => go(n)}>
            {finished ? "Final board" : "Live board"}
          </button>
          <button className="tint" onClick={fork}>
            <GitFork />
            What if?
          </button>
        </div>
      )}
    </div>
  );
}
export function fromMove(s) {
  return { from: s.slice(0, 2), to: s.slice(2, 4), promotion: s[4] || "q" };
}
function marker() {
  try {
    return (
      document.cookie.match(
        /(?:^|;\s*)__Host-pv-change=([a-f0-9-]{36})(?:;|$)/,
      )?.[1] || ""
    );
  } catch {
    return "";
  }
}
const playerSession = remote && marker();
export const hasLogin = !!playerSession;
function prefersPreviousAccount() {
  if (!remote || playerSession || window.top !== window) return false;
  try {
    return Number(localStorage.getItem("pv2-legacy")) > Date.now();
  } catch {
    return false;
  }
}
export function watchAccount() {
  if (!remote) return;
  if (new URLSearchParams(location.search).get("signedOut") === "1") {
    try {
      localStorage.removeItem("pv2-legacy");
    } catch {}
    history.replaceState(null, "", location.pathname + location.hash);
  }
  const check = (event) => {
    if (
      event?.type === "storage" &&
      !["pv2-auth", "pv2-legacy"].includes(event.key)
    )
      return;
    if (document.hidden) return;
    if (prefersPreviousAccount()) {
      location.replace(liveSite + location.pathname + location.hash);
    } else if (marker() !== playerSession) location.reload();
  };
  check();
  window.addEventListener("focus", check);
  window.addEventListener("storage", check);
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", check);
  return () => {
    window.removeEventListener("focus", check);
    window.removeEventListener("storage", check);
    window.removeEventListener("pageshow", check);
    document.removeEventListener("visibilitychange", check);
  };
}
let seat = "";
try {
  if (!standalone) seat = localStorage.getItem("pv2-seat") || "";
} catch {}
export async function api(op, params = {}, signal) {
  if (remote && marker() !== playerSession) {
    if (!document.hidden) location.reload();
    throw Error("Account changed.");
  }
  const guest = remote && !playerSession;
  const res = await fetch(
    playerSession
      ? "/api/member"
      : guest
        ? (onVercel ? "" : liveSite) + "/api/guest"
        : "/api/play",
    {
      credentials: guest ? "omit" : "same-origin",
      method: "POST",
      signal:
        signal ??
        (typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(12500)
          : undefined),
      headers: {
        "Content-Type": "application/json",
        ...(playerSession ? { "x-pv-change": playerSession } : {}),
        ...(guest && seat ? { "X-Playverse-Seat": seat } : {}),
      },
      body: JSON.stringify({ op, ...params }),
    },
  );
  if (playerSession && res.status === 401) {
    const body = await res.json().catch(() => null);
    // Invalidate only the matching public marker. A late 401 must never
    // overwrite the HttpOnly cookie issued by another tab.
    if (body?.expired && marker() === playerSession) {
      document.cookie =
        "__Host-pv-change=; Secure; SameSite=Lax; Path=/; Max-Age=0";
      try {
        localStorage.setItem("pv2-auth", crypto.randomUUID());
      } catch {}
    }
    if (!document.hidden && marker() !== playerSession) location.reload();
    throw Error("Sign in again to reconnect.");
  }
  if (guest && res.headers.has("x-playverse-seat")) {
    seat = res.headers.get("x-playverse-seat");
    try {
      localStorage.setItem("pv2-seat", seat);
    } catch {}
  }
  if (res.status >= 500)
    throw Error("Online service unavailable. Try again shortly.");
  const body = await res.json();
  if (!res.ok || body.error)
    throw Object.assign(
      Error(body.error || res.statusText || "Request failed"),
      { status: res.status },
    );
  return body;
}
export const day = () => new Date().toISOString().slice(0, 10);
export const textSide = (c) => (c === "w" ? t("White") : t("Black"));
export function Controls({ hint, undo, flip, paint }) {
  return (
    <div className="control">
      {[
        [ArrowDownUp, "Flip", flip],
        [Undo2, "Undo", undo],
        [Lightbulb, "Hint", hint],
        [Palette, "Style", paint],
      ].map(
        ([Icon, v, action]) =>
          action !== undefined && (
            <button key={v} onClick={action || undefined} disabled={!action}>
              <Icon />
              {t(v)}
            </button>
          ),
      )}
    </div>
  );
}
