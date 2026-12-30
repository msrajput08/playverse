import { guestOnly } from "./environment";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Bot, Users, Link2, Copy } from "lucide-react";
import { initial, advance, legal, bot, sq } from "./rules";
import { rng, type Props } from "./catalog";
export default function Duel(props: Props) {
  const { game, seed } = props;
  const [mode, M] = useState(guestOnly ? "" : location.hash.split("/")[1] || "");
  const online = mode.length === 24;
  if (!mode)
    return (
      <div className="modes">
        {(guestOnly ? [Bot, Users] : [Bot, Users, Link2]).map((Icon, i) => (
          <button
            key={i}
            onClick={() => {
              if (i === 2)
                location.hash =
                  game.id +
                  "/" +
                  crypto
                    .getRandomValues(new Uint8Array(12))
                    .reduce((a, x) => a + x.toString(16).padStart(2, "0"), "");
              else M(i ? "local" : "cpu");
            }}
          >
            <Icon size={38} />
            {["Computer", "Same device", "Private room"][i]}
          </button>
        ))}
      </div>
    );
  return (
    <MatchUI
      {...props}
      seed={online ? parseInt(mode.slice(0, 8), 16) : seed}
      mode={mode}
      online={online}
    />
  );
}
function MatchUI({
  game: { id, group },
  seed,
  finish,
  mode,
  online,
}: Props & { mode: string; online: boolean }) {
  const party = group === "Party",
    cpu = mode === "cpu",
    local = mode === "local";
  const [s] = useState(() => initial(id, seed)),
    [tick, T] = useState(0),
    [seat, S] = useState(0),
    [ready, R] = useState(!online),
    [message, M] = useState("Connecting…"),
    [selected, P] = useState(-1),
    [promote, H] = useState<number[]>([]),
    [reveal, V] = useState(false),
    [green, G] = useState(false),
    [copied, C] = useState(false);
  const ws = useRef<WebSocket | null>(null),
    greenAt = useRef(0);
  const random = rng(seed),
    a = random(32) + 12,
    b = random(23) + 10,
    ans = random(3),
    phrase = [
      "silver rocket",
      "paint the stars",
      "brave little fox",
      "blue moon rising",
    ][random(4)];
  function apply(from: number, i: number) {
    if (s.result !== -1) return;
    if (party) {
      if (i !== 0 && i !== 1) return;
      s.result = i === 1 ? from : 1 - from;
    } else {
      if (from !== s.turn || !legal(s, id).includes(i)) return;
      advance(s, id, i);
    }
    T((n) => n + 1);
    P(-1);
    V(false);
    H([]);
  }
  function send(i: number, p = s.turn) {
    if (!ready) return;
    if (online) {
      if (ws.current?.readyState === 1) ws.current.send(String(i));
    } else apply(p, i);
  }
  useEffect(() => {
    if (!online) return;
    let active = true;
    const socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/room/" +
        id +
        "/" +
        mode,
    );
    ws.current = socket;
    socket.onmessage = (e) => {
      if (!active) return;
      const m = JSON.parse(e.data);
      if ("seat" in m) {
        S(m.seat);
        M("Invite a friend");
      }
      if (m.ready) R(true);
      if ("from" in m) apply(m.from, m.move);
    };
    socket.onclose = (e) => {
      if (active) {
        R(false);
        M(
          e.code === 1008
            ? "Room full or unavailable"
            : "Room closed · return to games to start again",
        );
      }
    };
    return () => {
      active = false;
      socket.close();
    };
  }, []);
  useEffect(() => {
    if (!ready || !party) return;
    const start = id === "reflex" ? 1600 + random(3000) : 0;
    greenAt.current = performance.now() + start;
    const t = setTimeout(() => G(true), start);
    const c = cpu
      ? setTimeout(
          () => apply(1, 1),
          start + ({ reflex: 380, duomath: 5000, keys: 9500 }[id] || 3000),
        )
      : 0;
    return () => {
      clearTimeout(t);
      clearTimeout(c);
    };
  }, [ready]);
  useEffect(() => {
    if (s.result !== -1) {
      const win = s.result === seat;
      const label =
        s.result === 2
          ? "Draw"
          : local
            ? "Player " + (s.result + 1) + " wins"
            : win
              ? "You win!"
              : "Opponent wins";
      const t = setTimeout(
        () => finish(s.result === 2 ? 50 : local || win ? 100 : 0, label),
        550,
      );
      return () => clearTimeout(t);
    }
    if (!party && cpu && s.turn === 1) {
      const t = setTimeout(() => apply(1, bot(s, id)), 520);
      return () => clearTimeout(t);
    }
  }, [tick]);
  if (!ready)
    return (
      <div className="invite">
        <h2>{message}</h2>
        {message === "Invite a friend" && (
          <>
            <QRCodeSVG value={location.href} size={142} marginSize={3} />
            <input
              aria-label="Room link"
              readOnly
              value={location.href}
              onFocus={(e) => e.target.select()}
            />
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  C(true);
                } catch {
                  M("Invite a friend");
                }
              }}
            >
              <Copy />
              {copied ? "Copied" : "Copy invite link"}
            </button>
            <p>Waiting for player 2 · Share privately</p>
          </>
        )}
      </div>
    );
  if (party)
    return (
      <div className="party">
        {(local ? [0, 1] : [seat]).map((p) => (
          <div className="deck" key={p}>
            <b>
              {local
                ? "Player " + (p + 1)
                : "You vs " + (cpu ? "computer" : "friend")}
            </b>
            {id === "reflex" ? (
              <button
                className={"reflex " + (green ? "go" : "")}
                onClick={() => send(+(performance.now() >= greenAt.current), p)}
              >
                {green ? "TAP!" : "Wait…"}
              </button>
            ) : id === "duomath" ? (
              <>
                <h2>
                  {a} + {b}
                </h2>
                <div className="row">
                  {[0, 1, 2].map((i) => (
                    <button key={i} onClick={() => send(+(i === ans), p)}>
                      {a + b + i - ans}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h2>{phrase}</h2>
                <input
                  aria-label={"Player " + (p + 1)}
                  autoComplete="off"
                  onPaste={(e) => e.preventDefault()}
                  onChange={(e) => {
                    if (e.target.value === phrase) send(1, p);
                  }}
                />
              </>
            )}
          </div>
        ))}
      </div>
    );
  const mine = local || s.turn === seat,
    actions = legal(s, id),
    player = local ? s.turn : seat;
  const can = (i: number) => mine && actions.includes(i);
  const top = s.cells.at(-1)!;
  function card(v: number, i: number) {
    return (
      <button
        key={i}
        className={"colorcard c" + Math.floor(v / 7)}
        disabled={i < 0 || !can(i)}
        onClick={() => send(i)}
      >
        {"◆▲●★"[Math.floor(v / 7)]}
        {(v % 7) + 1}
      </button>
    );
  }
  return (
    <>
      <div className="status">
        {s.result >= 0
          ? "Round over"
          : (local ? "Player " + (s.turn + 1) : mine ? "Your" : "Opponent’s") +
            " turn"}{" "}
        {s.chess && (s.turn ? " · Black" : " · White")}
        {s.chess?.inCheck() ? " · Check!" : ""}
      </div>
      {id === "chess" ? (
        <>
          {!!promote.length && (
            <div className="row">
              {promote.map((m) => (
                <button onClick={() => send(m)} key={m}>
                  {["Queen", "Rook", "Bishop", "Knight"][Math.floor(m / 4096)]}
                </button>
              ))}
            </div>
          )}
          <div className="board chessboard">
            {s
              .chess!.board()
              .flat()
              .map((_, j) => {
                const i = seat === 1 ? 63 - j : j,
                  v = s.chess!.board().flat()[i],
                  dest = actions.filter(
                    (m) =>
                      Math.floor((m % 4096) / 64) === selected && m % 64 === i,
                  );
                return (
                  <button
                    key={i}
                    aria-label={sq(i)}
                    className={(Math.floor(i / 8) + i) % 2 ? "dark" : ""}
                    data-selected={selected === i}
                    disabled={!mine}
                    onClick={() => {
                      if (dest.length > 1) H(dest);
                      else if (dest.length) send(dest[0]);
                      else {
                        H([]);
                        P(selected === i ? -1 : i);
                      }
                    }}
                  >
                    {v && (
                      <span className={v.color}>
                        {"♚♛♜♝♞♟"["kqrbnp".indexOf(v.type)]}
                      </span>
                    )}
                    {!!dest.length && <i />}
                  </button>
                );
              })}
          </div>
        </>
      ) : id === "nim" ? (
        <div className="deck">
          <h2>{"💎".repeat(s.cells.length)}</h2>
          <div className="row">
            {actions.map((i) => (
              <button key={i} disabled={!mine} onClick={() => send(i)}>
                Take {i}
              </button>
            ))}
          </div>
        </div>
      ) : id === "chroma" ? (
        <div className="deck">
          <p>Opponent · {s.hands[1 - player].length} cards</p>
          {card(top, -1)}
          {local && !reveal ? (
            <button onClick={() => V(true)}>Reveal my hand</button>
          ) : (
            <div className="row">
              {s.hands[player].map(card)}
              {can(99) && <button onClick={() => send(99)}>Draw & pass</button>}
            </div>
          )}
        </div>
      ) : (
        <>
          <p>{id === "xo" ? "P1 ×   ·   P2 ○" : "P1 🟡   ·   P2 🔴"}</p>
          <div
            className={"board " + id}
            style={{
              gridTemplateColumns:
                "repeat(" + { xo: 3, four: 7, discs: 8 }[id] + ",1fr)",
            }}
          >
            {s.cells.map((v, i) => (
              <button
                aria-label={"Cell " + i}
                key={i}
                disabled={!can(id === "four" ? i % 7 : i)}
                onClick={() => send(id === "four" ? i % 7 : i)}
              >
                {id === "xo" ? (
                  " ×○"[v]
                ) : (
                  <span className={"piece p" + v}>
                    {id === "discs" && can(i) ? "·" : ""}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
