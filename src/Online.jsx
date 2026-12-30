import { useEffect, useState, useRef, useMemo } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { api, Controls, Frame, History, Seat, fromMove, textSide } from "./ui";
import {
  Globe2,
  Link2,
  Copy as CopyIcon,
  Flag,
  Handshake,
  Trophy,
  Radio,
  UsersRound,
  ShieldCheck,
} from "lucide-react";
import { sound } from "./tools";
const groups = { bullet: "1 min", blitz: "5 min", rapid: "10 min" };
function clock(ms) {
  const n = Math.ceil(Math.max(0, ms) / 1000);
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
export function Pools({ mode, set }) {
  return (
    <div className="tabs">
      {Object.keys(groups).map((k) => (
        <button
          key={k}
          className={mode === k ? "active" : ""}
          onClick={() => set(k)}
        >
          {k[0].toUpperCase() + k.slice(1)}
          <small>{groups[k]}</small>
        </button>
      ))}
    </div>
  );
}
export function Rankings({ profile }) {
  const [mode, M] = useState("rapid"),
    [data, D] = useState(null),
    [err, E] = useState("");
  useEffect(() => {
    let active = true;
    D(null);
    E("");
    api("ranking", { mode })
      .then((d) => {
        if (active) D(d);
      })
      .catch((e) => E(e.message));
    return () => {
      active = false;
    };
  }, [mode]);
  return (
    <>
      <Pools mode={mode} set={M} />
      <p>
        Separate Elo ratings per clock. New players start at 1200. Only rated
        games count.
      </p>
      {err || !data ? (
        err || "Loading…"
      ) : (
        <>
          <div className="notice">
            {data.rank
              ? "Your rank #" + data.rank + " · " + data.rating + " Elo"
              : profile?.member
                ? "Play a rated match to earn a rank."
                : "Sign in to earn a rating."}
          </div>
          {data.list.length ? (
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Games</th>
                  <th>Elo</th>
                </tr>
              </thead>
              <tbody>
                {data.list.map((x, i) => (
                  <tr key={x.alias}>
                    <td>
                      {data.list.findIndex((a) => a.rating === x.rating) + 1}
                    </td>
                    <td>{x.alias}</td>
                    <td>{x.games}</td>
                    <td>{x.rating}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No rated games yet for this clock.</p>
          )}
        </>
      )}
    </>
  );
}
export default function Online({
  settings,
  profile,
  paint,
  rank,
  login,
  fork,
  refresh,
  select,
  active,
  lock,
}) {
  const [mode, M] = useState("rapid"),
    [rated, R] = useState(false),
    [m, Set] = useState(null),
    [waiting, W] = useState(false),
    [pending, B] = useState(false),
    [error, E] = useState(""),
    [confirm, C] = useState(false),
    [now, N] = useState(Date.now()),
    [flip, F] = useState(false),
    [review, V] = useState(null);
  const [reported, Report] = useState(null);
  const [invite, I] = useState(null),
    [copied, Copy] = useState(false);
  const [incoming, Incoming] = useState(() =>
    location.hash.startsWith("#invite=") ? location.hash.slice(8) : "",
  );
  const link = invite ? location.origin + "/#invite=" + invite : "";
  const scroll = useRef();
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [m?.moves.length]);
  const queued = useRef(null),
    busy = useRef(false),
    stale = useRef(false),
    current = useRef(null);
  async function send(op, extra = {}) {
    if (busy.current) {
      if (op !== "poll" && !pending && !queued.current) {
        queued.current = [op, extra];
        B(true);
      }
      return;
    }
    busy.current = true;
    if (op !== "poll") B(true);
    try {
      const old = current.current;
      const response = await api(op, {
        mode,
        rated,
        game: old?.id,
        version: old?.version,
        ...extra,
      });
      if (stale.current) return;
      E("");
      if (response.same) {
        const fresh = {
          ...old,
          elapsed: response.elapsed,
          received: Date.now(),
        };
        current.current = fresh;
        Set(fresh);
        return;
      }
      I(response.invite || null);
      if (op === "invite") Copy(false);
      W(!!response.waiting);
      if (response.id) {
        if (old && response.moves.length > old.moves.length) sound("move");
        const updated = { ...response, received: Date.now() };
        current.current = updated;
        Set(updated);
        if (!old) {
          F(response.color === "b");
          Incoming("");
          history.replaceState(null, "", "#online");
          if (!response.result) window.scrollTo({ top: 0, behavior: "smooth" });
        }
        if (response.result && !old?.result) refresh();
      }
    } catch (e) {
      if (!stale.current)
        E(
          e.name === "TimeoutError"
            ? "Connection timed out. Check your connection and retry."
            : e.message,
        );
    } finally {
      busy.current = false;
      B(false);
      const follow = queued.current;
      queued.current = null;
      if (!stale.current && follow) send(...follow);
    }
  }
  useEffect(() => {
    stale.current = false;
    if (select || active) send("poll", { game: select || active });
    return () => {
      stale.current = true;
      lock(false);
    };
  }, []);
  const live = !!m && !m.result;
  useEffect(() => {
    lock(waiting || live || pending);
    if (!live && !waiting) return;
    const poll = setInterval(
      () => send("poll"),
      waiting ? 2000 : m?.mode === "bullet" ? 700 : 1200,
    );
    const tick = setInterval(() => N(Date.now()), 300);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [live, waiting, pending]);
  const g = useMemo(() => {
    const board = new Chess();
    for (let v of m?.moves || []) board.move(fromMove(v));
    if (m)
      board.header(
        "White",
        m.white,
        "Black",
        m.black,
        "Event",
        "Playverse " + m.mode,
        "Result",
        m.result === "draw"
          ? "1/2-1/2"
          : m.result === "w"
            ? "1-0"
            : m.result === "b"
              ? "0-1"
              : "*",
      );
    return board;
  }, [m?.id, m?.moves?.length]);
  const moveList = useMemo(() => g.history({ verbose: true }), [g]);
  if (!m)
    return (
      <>
        <div className="boardArea onlinePreview">
          <Seat
            label={waiting ? "Looking for a player" : "Opponent"}
            side="b"
          />
          <Board game={g} {...settings} open={false} />
          <Seat side="w" label={profile?.alias || "Guest"} />
        </div>
        <aside className="panel">
          <div className="kicker">
            <Globe2 />
            Worldwide matchmaking
          </div>
          <h2>
            {waiting
              ? invite
                ? "Invite a friend"
                : "Finding a player…"
              : incoming
                ? "Chess invitation"
                : "Play online"}
          </h2>
          {waiting ? (
            <>
              {invite ? (
                <>
                  <p>
                    Share this single-use link. Keep this tab open until your
                    friend joins for a {groups[mode]} casual game.
                  </p>
                  <input
                    className="urlBox"
                    aria-label="Invitation link"
                    readOnly
                    value={link}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    className="primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(link);
                        Copy(true);
                      } catch {
                        document.querySelector(".urlBox").select();
                        E("Select the link and copy it manually.");
                      }
                    }}
                  >
                    <CopyIcon />
                    {copied ? "Copied" : "Copy invite link"}
                  </button>
                  <div className="notice">Waiting for your friend…</div>
                </>
              ) : (
                <>
                  <div className="radar">
                    <Radio />
                  </div>
                  <p>
                    {groups[mode]} · {rated ? "Rated" : "Casual"}. Waiting for
                    another person in this queue. Stay on this page.
                  </p>
                </>
              )}
              <button onClick={() => send("cancel")} disabled={pending}>
                Cancel search
              </button>
            </>
          ) : incoming ? (
            <>
              <div className="notice">
                {groups[incoming.split(":")[0]] || "Private"} · Casual game
              </div>
              <p>
                Join your friend on this device. The clock starts when you
                accept.
              </p>
              <button
                className="primary"
                disabled={pending || !profile}
                onClick={() => send("claim", { invite: incoming })}
              >
                Join game
              </button>
              <button
                disabled={pending}
                onClick={() => {
                  Incoming("");
                  E("");
                  history.replaceState(null, "", "#online");
                }}
              >
                Back to matchmaking
              </button>
            </>
          ) : (
            <>
              <Pools mode={mode} set={M} />
              <div className="tabs">
                <button
                  className={!rated ? "active" : ""}
                  onClick={() => R(false)}
                >
                  Casual
                </button>
                <button
                  className={rated ? "active" : ""}
                  onClick={() => R(true)}
                >
                  Rated
                </button>
              </div>
              <p>
                {rated
                  ? "Play a signed-in opponent near your rating. Elo changes after a result."
                  : "Guests welcome. Play another person using the same clock. No rating changes."}
              </p>
              {rated && !profile?.member ? (
                <a className="exit primary" href={login} target="_top">
                  Sign in for rated chess
                </a>
              ) : (
                <button
                  className="primary"
                  disabled={pending || !profile}
                  onClick={() => send("join")}
                >
                  <UsersRound />
                  Find opponent
                </button>
              )}
              {!rated ? (
                <button
                  disabled={pending || !profile}
                  onClick={() => send("invite")}
                >
                  <Link2 />
                  Invite a friend
                </button>
              ) : (
                <div className="fair">
                  <ShieldCheck />
                  Both players must move. Only the first three completed games
                  per opponent and clock count in 24 hours. Play without outside
                  assistance. Move choices and clock patterns are checked for
                  fair play.
                </div>
              )}
              <button onClick={rank}>
                <Trophy />
                World rankings
              </button>
            </>
          )}
          {error && <div className="notice">{error}</div>}
        </aside>
      </>
    );
  const moves = moveList,
    show =
      review === null
        ? g
        : new Chess(review ? moves[review - 1].after : undefined);
  const last = review === null ? moves.at(-1) : moves[review - 1];
  function seat(c) {
    const hot = live && g.turn() === c;
    return (
      <Seat
        side={c}
        kind="player"
        label={c === m.color ? "You" : c === "w" ? m.white : m.black}
        hot={hot}
        history={moves.slice(0, review ?? moves.length)}
        clock={clock(
          m[c + "c"] - (hot ? m.elapsed + Math.max(0, now - m.received) : 0),
        )}
        style={settings.style}
        rating={m.rated ? m[c + "r"] : null}
      />
    );
  }
  const allowed = live && m.color === g.turn() && !pending;
  return (
    <>
      <div className="boardArea">
        {seat(flip ? "w" : "b")}
        <Board
          {...settings}
          flip={flip}
          game={show}
          last={last}
          open={allowed}
          play={(v) =>
            send("move", { from: v.from, to: v.to, promotion: v.promotion })
          }
        />
        {seat(flip ? "b" : "w")}
        <Controls paint={paint} flip={() => F(!flip)} />
      </div>
      <aside className="panel">
        <span className="kicker">
          {m.mode} · {m.rated ? "Rated" : "Casual"}
        </span>
        <h2>
          {m.result
            ? m.result === "draw"
              ? "Draw"
              : m.result === m.color
                ? "You won"
                : "You lost"
            : g.turn() === m.color
              ? "Your move"
              : "Opponent’s move"}
        </h2>
        {m.result ? (
          <>
            <p>
              {m.reason}
              {m.rated
                ? " · " + (m.delta >= 0 ? "+" : "") + m.delta + " Elo"
                : ""}
            </p>
            <History
              finished
              side={m.color}
              game={g}
              review={review}
              setReview={V}
              fork={() => fork(show.fen())}
            />
            <button
              className="primary"
              onClick={() => {
                Set(null);
                current.current = null;
                V(null);
                refresh();
              }}
            >
              Play another
            </button>
            {m.rated === 1 && (
              <button
                disabled={reported === m.id}
                onClick={async () => {
                  try {
                    await api("report", { game: m.id });
                    Report(m.id);
                  } catch (err) {
                    E(err.message);
                  }
                }}
              >
                <ShieldCheck />
                {reported === m.id
                  ? "Review requested"
                  : "Report suspected assistance"}
              </button>
            )}
          </>
        ) : (
          <>
            <div className="moves" ref={scroll}>
              {moves.map(
                (v, i) =>
                  i % 2 === 0 && (
                    <div key={i}>
                      <small>{i / 2 + 1}.</small>
                      <b>{v.san}</b>
                      <b>{moves[i + 1]?.san}</b>
                    </div>
                  ),
              )}
            </div>
            <p>{g.inCheck() ? "Check! " : ""}Clocks run while you are away.</p>
            <button
              disabled={pending || m.draw === m.color}
              onClick={() => send(m.draw ? "accept" : "offer")}
            >
              <Handshake />
              {!m.draw
                ? "Offer draw"
                : m.draw === m.color
                  ? "Draw offered"
                  : "Accept draw"}
            </button>
            <button disabled={pending} onClick={() => C(true)}>
              <Flag />
              Resign
            </button>
          </>
        )}
        {error && <p>{error}</p>}
      </aside>
      {confirm && (
        <Frame title="Resign match?" close={() => C(false)}>
          <p>Your opponent will win this match.</p>
          <button
            onClick={() => {
              C(false);
              send("resign");
            }}
          >
            Resign
          </button>
        </Frame>
      )}
    </>
  );
}
