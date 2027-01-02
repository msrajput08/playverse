import { dimension } from "./metrics";
import { useAdBreak } from "./useAdBreak.js";
import { openRoom } from "./room";
import { ClockValue, MatchStatus } from "./MatchStatus";
import { moveConfirmed } from "./match";
import { newestChat } from "./chatState";
import { track } from "./locale";
import Chat from "./Chat";
import { MatchActions, DrawCard, useCompactMatch } from "./MatchActions";
import { local, shareBase, pageIndex, t, detail, name } from "./locale";
import { useEffect, useState, useRef, useMemo } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { api, Controls, Frame, History, Seat, fromMove, textSide } from "./ui";
import {
  Globe2,
  Link2,
  Copy as CopyIcon,
  CheckCheck,
  Handshake,
  Trophy,
  Radio,
  UsersRound,
  ShieldCheck,
} from "lucide-react";
import { sound } from "./tools";
const groups = { bullet: "1 min", blitz: "5 min", rapid: "10 min" };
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
  targetFriend,
  active,
  lock,
}) {
  const [mode, M] = useState("rapid"),
    [rated, R] = useState(
      () =>
        location.hash === "#online" &&
        new URLSearchParams(location.search).get("rated") === "1",
    ),
    [m, Set] = useState(null),
    [waiting, W] = useState(false),
    [pending, B] = useState(false),
    [error, E] = useState(""),
    [confirm, C] = useState(false),
    [preview, Preview] = useState(null),
    [flip, F] = useState(false),
    [review, V] = useState(null);
  const [reported, Report] = useState(null);
  const [opponent, choose] = useState(targetFriend);
  const [invite, I] = useState(null),
    [copied, Copy] = useState(false);
  const [incoming, Incoming] = useState(() =>
    location.hash.startsWith("#invite=") ? location.hash.slice(8) : "",
  );
  const link = invite ? shareBase + local(3) + "#invite=" + invite : "";
  const compact = useCompactMatch();
  const [sheet, setSheet] = useState(null);
  const [minimized, minimize] = useState(false);
  const failures = useRef(0);
  const uncertain = useRef(null);
  const [resume, setResume] = useState(() => select || active || null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [recovering, setRecovering] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [retry, setRetry] = useState(0);
  const reconnect = () => setRetry((n) => n + 1);
  useEffect(() => {
    if (!receipt) return;
    const timer = setTimeout(
      () => setReceipt(null),
      receipt === "confirmed" ? 1800 : 5000,
    );
    return () => clearTimeout(timer);
  }, [receipt]);
  const clockAnchor = useRef(0);
  const historyCache = useRef(null);

  const queued = useRef(null),
    busy = useRef(null),
    stale = useRef(false),
    current = useRef(null);
  const stream = useRef(null),
    buffered = useRef(null);
  const [paired, setPaired] = useState(false);
  const reconcile = useRef(false);
  function roomReady(value) {
    dimension("link", value ? "socket_open" : "socket_lost");
    reconcile.current = true;
    if (busy.current?.op === "poll") {
      busy.current.controller.abort();
      busy.current = null;
    }
    setPaired(value);
    reconnect();
  }
  function accept(response, op) {
    const old = current.current;
    if (
      old &&
      (old.id !== response.id ||
        old.version > response.version ||
        (old.result && (!response.result || old.version >= response.version)))
    )
      return;
    if (response.id) {
      if (old?.result && !select && response.rematch?.startsWith("next:")) {
        enterRematch(response.rematch.slice(5));
        return;
      }
      const trace = uncertain.current;
      if (trace) {
        setReceipt(moveConfirmed(trace, response) ? "confirmed" : "rejected");
        uncertain.current = null;
        Preview(null);
      }
      if (old && !old.result && response.reason?.startsWith("Checkmate"))
        sound("mate");
      else if (
        old &&
        op !== "move" &&
        response.moves.length >
          old.moves.length + (trace && moveConfirmed(trace, response) ? 1 : 0)
      )
        sound("move");
      const updated = {
        ...response,
        chat: newestChat(current.current?.chat, response.chat),
        received: Date.now(),
      };
      clockAnchor.current = updated.received - updated.elapsed;
      if (!old || old.draw !== response.draw) {
        minimize(false);
        if (
          response.draw &&
          response.draw !== response.color &&
          !response.result
        ) {
          setSheet(null);
          C(false);
          if (old) sound("deal");
        }
      }
      if (response.result) {
        setSheet(null);
        C(false);
      }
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
  }
  function push(state) {
    const old = current.current;
    if (stale.current || !old) return;
    if (old.result) {
      if (state.id === old.id && state.result && state.version > old.version)
        accept(state, "rematch");
      return;
    }
    if (!state.id) {
      const chat = newestChat(old.chat, state.chat);
      if (chat !== old.chat) {
        current.current = { ...old, chat };
        Set(current.current);
      }
      return;
    }
    if (state.id !== old.id || state.version <= old.version) return;
    // A verified echo may arrive before the HTTP acknowledgement. It is
    // safe to finish a move only if the signed, committed ply matches.
    if (
      busy.current?.op === "move" &&
      uncertain.current &&
      moveConfirmed(uncertain.current, state)
    ) {
      busy.current.controller.abort();
      busy.current = null;
      B(false);
    }
    if (busy.current && busy.current.op !== "poll") {
      if (!buffered.current || buffered.current.version < state.version)
        buffered.current = state;
      return;
    }
    if (busy.current) {
      busy.current.controller.abort();
      busy.current = null;
    }
    failures.current = 0;
    setRecovering(false);
    E("");
    accept(state, "push");
  }
  async function send(op, extra = {}) {
    // A clock poll should never cost the player a network round trip.
    if (
      busy.current &&
      !(
        op !== "poll" &&
        current.current &&
        busy.current.op === "poll" &&
        !queued.current
      )
    ) {
      if (op !== "poll" && !pending && !queued.current) {
        queued.current = [op, extra];
        B(true);
      }
      return;
    }
    // Supersede a held poll without delaying an intentional player action.
    busy.current?.controller.abort();
    const request = { op, controller: new AbortController() };
    const timeout = setTimeout(
      () => request.controller.abort(),
      op === "poll" ? 5000 : 8500,
    );
    busy.current = request;
    if (op !== "poll") B(true);
    try {
      const old = current.current;
      const response = await api(
        op,
        {
          mode,
          rated,
          game: old?.id,
          stream: op !== "poll" && !!stream.current?.ready,
          version:
            op === "poll" && uncertain.current ? undefined : old?.version,
          lastChat: old?.chat?.at(-1)?.id,
          ...extra,
        },
        request.controller.signal,
      );
      if (stale.current || busy.current !== request) return;
      if (response.packet) {
        stream.current?.forward(response.packet);
        delete response.packet;
      }
      failures.current = 0;
      setRecovering(false);
      setResume(null);
      E("");
      if (response.same) {
        const fresh = {
          ...old,
          chat: newestChat(current.current?.chat, response.chat),
          elapsed: response.elapsed,
          received: Date.now(),
        };
        current.current = fresh;
        // The countdown ticks independently. Only redraw on real changes.
        if (
          fresh.chat !== old.chat ||
          Math.abs(fresh.received - fresh.elapsed - clockAnchor.current) > 180
        ) {
          clockAnchor.current = fresh.received - fresh.elapsed;
          Set(fresh);
        }
        return response.watching;
      }
      if (op === "cancel" || response.id) choose(null);
      I(response.invite || null);
      if (op === "invite") {
        track("invite_created");
        Copy(false);
      }
      W(!!response.waiting);
      if (response.id) accept(response, op);
    } catch (e) {
      if (!stale.current && busy.current === request) {
        if (op === "poll" && ++failures.current === 1)
          dimension("link", "sync_error");
        const refused =
          e.status >= 400 &&
          e.status < 500 &&
          e.status !== 408 &&
          e.status !== 429;
        if (op === "move" && refused) {
          uncertain.current = null;
          Preview(null);
          setReceipt("rejected");
        }
        if (!refused && (current.current || resume || waiting)) {
          setRecovering(true);
          E("");
          return;
        }
        if (resume && refused) setResume(null);
        if (refused && current.current && (op === "move" || e.status === 409))
          setRecovering(true);
        E(
          e.name === "TimeoutError"
            ? "Connection timed out. Check your connection and retry."
            : e.message,
        );
      }
    } finally {
      clearTimeout(timeout);
      if (busy.current !== request) return;
      busy.current = null;
      B(false);
      const bufferedState = buffered.current;
      buffered.current = null;
      if (bufferedState) push(bufferedState);
      const follow = queued.current;
      queued.current = null;
      if (!stale.current && follow) send(...follow);
    }
  }
  useEffect(() => {
    stale.current = false;
    function disconnected() {
      setOffline(true);
      busy.current?.controller.abort();
    }
    function online() {
      setOffline(false);
      if (current.current && !current.current.result) setRecovering(true);
      reconnect();
    }
    window.addEventListener("offline", disconnected);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", disconnected);
      window.removeEventListener("online", online);
      stale.current = true;
      busy.current?.controller.abort();
      lock(false);
    };
  }, []);
  const live = !!m && !m.result;
  const [expired, expire] = useState("");
  const canRepeat = !!(
    m?.result &&
    m.rematchMs > 0 &&
    expired !== m.id &&
    !select &&
    m.rematch !== "closed" &&
    !m.rematch?.startsWith("next:")
  );
  const connected = live || canRepeat;
  function enterRematch(id) {
    current.current = null;
    buffered.current = null;
    queued.current = null;
    uncertain.current = null;
    Set(null);
    V(null);
    Preview(null);
    E("");
    setReceipt(null);
    setSheet(null);
    minimize(false);
    setResume(id);
  }
  useEffect(() => {
    if (!canRepeat) return;
    const timer = setTimeout(() => expire(m.id), m.rematchMs);
    return () => clearTimeout(timer);
  }, [canRepeat, m?.id, m?.version]);
  useEffect(() => {
    if (!canRepeat || offline || pending) return;
    let timer,
      disposed = false;
    const sync = async () => {
      if (!document.hidden) await send("poll");
      if (!disposed) timer = setTimeout(sync, paired ? 15000 : 4500);
    };
    const wake = () => {
      clearTimeout(timer);
      if (!document.hidden) sync();
    };
    document.addEventListener("visibilitychange", wake);
    timer = setTimeout(sync, paired ? 800 : 1600);
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [canRepeat, offline, m?.id, paired, pending]);

  useAdBreak(!!m?.result);
  const incomingDraw = live && m.draw && m.draw !== m.color;
  const showDraw = incomingDraw && !minimized && !sheet && !confirm;
  useEffect(() => {
    if (!compact) setSheet(null);
  }, [compact]);
  useEffect(() => {
    if (!connected || offline) return;
    const id = m.id;
    const room = openRoom(id, roomReady, (state) => {
      if (current.current?.id === id) push(state);
    });
    stream.current = room;
    return () => {
      room?.close();
      setPaired(false);
      stream.current = null;
      buffered.current = null;
    };
  }, [connected, m?.id, offline]);
  useEffect(() => {
    lock(waiting || live || pending || !!resume);
  }, [live, waiting, pending, resume]);
  useEffect(() => {
    if ((!live && !waiting && !resume) || pending || offline) return;
    const opponent = live && m.fen.split(" ")[1] !== m.color;
    let closed = false,
      pollCycle = 0,
      timer;
    function auditDelay() {
      const state = current.current;
      if (!state) return 1000;
      const turn = state.fen.split(" ")[1];
      const remaining =
        state[turn + "c"] - state.elapsed - (Date.now() - state.received);
      return Math.max(150, Math.min(12000, remaining + 90));
    }
    function schedule(delay) {
      clearTimeout(timer);
      if (!closed) timer = setTimeout(sync, delay);
    }
    async function sync() {
      if (closed) return;
      const cycle = ++pollCycle;
      reconcile.current = false;
      const watching = await send("poll", {
        ...(resume ? { game: resume } : {}),
        watch: !paired && opponent && !document.hidden && !recovering,
      });
      if (closed || cycle !== pollCycle) return;
      const delay = failures.current
        ? Math.min(5000, 500 * 2 ** Math.min(failures.current, 4))
        : paired
          ? auditDelay()
          : document.hidden
            ? 3000
            : waiting
              ? 850
              : !opponent
                ? 1100
                : watching
                  ? 10
                  : 280;
      schedule(delay);
    }
    const wake = () => {
      pollCycle++;
      // A suspended browser can resume with an old, unfinished request.
      if (!document.hidden && busy.current?.op === "poll") {
        busy.current.controller.abort();
        busy.current = null;
      }
      schedule(document.hidden ? 3000 : 0);
    };
    document.addEventListener("visibilitychange", wake);
    schedule(
      paired && !recovering
        ? reconcile.current
          ? 0
          : auditDelay()
        : recovering || resume || reconcile.current
          ? 0
          : document.hidden
            ? 3000
            : opponent
              ? 10
              : waiting
                ? 650
                : 900,
    );
    return () => {
      closed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [
    live,
    waiting,
    pending,
    m?.id,
    m?.version,
    resume,
    offline,
    recovering,
    retry,
    paired,
  ]);
  // Keep live rendering independent of game length. Rebuild the full PGN
  // only for a finished game, or if a reconnect replaces the move prefix.
  const position = useMemo(() => {
    const prev = historyCache.current;
    const append =
      m &&
      !m.result &&
      prev?.id === m.id &&
      prev.moves.length <= m.moves.length &&
      prev.moves.every((v, i) => v.lan === m.moves[i]);
    const board = append ? new Chess(prev.board.fen()) : new Chess();
    const moves = append ? [...prev.moves] : [];
    for (let i = moves.length; i < (m?.moves.length || 0); i++)
      moves.push(board.move(fromMove(m.moves[i])));
    if (m?.result)
      board.header(
        "White",
        m.white,
        "Black",
        m.black,
        "Event",
        "Playverse " + m.mode,
        "Result",
        m.result === "draw" ? "1/2-1/2" : m.result === "w" ? "1-0" : "0-1",
      );
    return { id: m?.id, board, moves };
  }, [m?.id, m?.moves?.length, m?.result, m?.fen]);
  useEffect(() => {
    historyCache.current = position;
  }, [position]);
  const { board: g, moves: moveList } = position;
  const interrupted = offline || recovering;
  const statusLine = (
    <MatchStatus
      paired={paired}
      offline={offline}
      recovering={recovering}
      sending={!!preview}
      receipt={receipt}
      retry={reconnect}
    />
  );
  if (!m && resume)
    return (
      <aside className="panel">
        <h2>{t("Play online")}</h2>
        {interrupted ? statusLine : t("Syncing game…")}
      </aside>
    );
  if (!m)
    return (
      <>
        <div className="boardArea onlinePreview">
          <Seat
            label={waiting ? t("Looking for a player") : t("Opponent")}
            side="b"
          />
          <Board game={g} {...settings} open={false} />
          <Seat side="w" label={profile?.alias || "Guest"} />
        </div>
        <aside className="panel">
          {interrupted && statusLine}
          <div className="kicker">
            <Globe2 />
            {t("Worldwide matchmaking")}
          </div>
          <h2>
            {waiting
              ? invite
                ? t("Invite a friend")
                : t("Finding a player…")
              : incoming
                ? t("Chess invitation")
                : pageIndex === 3
                  ? name(3)
                  : t("Play online")}
          </h2>
          {waiting ? (
            <>
              {invite && opponent ? (
                <p role="status">
                  {t("Waiting for")} @{opponent.alias} · {groups[mode]}
                </p>
              ) : invite ? (
                <>
                  <p>
                    {t("Share the link and keep this tab open.")} ·{" "}
                    {groups[mode]}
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
                    {copied ? "Copied" : t("Copy invite link")}
                  </button>
                  <div className="notice">Waiting for your friend…</div>
                </>
              ) : (
                <>
                  <div className="radar">
                    <Radio />
                  </div>
                  <p>
                    {groups[mode]} · {rated ? t("Rated") : t("Casual")}. Waiting
                    for another person in this queue. Stay on this page.
                  </p>
                </>
              )}
              <button onClick={() => send("cancel")} disabled={pending}>
                {t("Cancel search")}
              </button>
            </>
          ) : incoming ? (
            <>
              <div className="notice">
                {groups[incoming.split(":")[0]] || "Private"} · Casual game
              </div>
              <p>{t("The clock starts when you join.")}</p>
              <button
                className="primary"
                disabled={pending || !profile}
                onClick={() => send("claim", { invite: incoming })}
              >
                {t("Join game")}
              </button>
              <button
                disabled={pending}
                onClick={() => {
                  Incoming("");
                  E("");
                  history.replaceState(null, "", "#online");
                }}
              >
                {t("Back to matchmaking")}
              </button>
            </>
          ) : opponent ? (
            <>
              <Pools mode={mode} set={M} />
              <p>
                {t("Casual")} · @{opponent.alias}
              </p>
              <button
                className="primary"
                disabled={pending || !profile}
                onClick={() =>
                  send("invite", { friend: opponent.ref, rated: false })
                }
              >
                {t("Challenge")} @{opponent.alias}
              </button>
              <button disabled={pending} onClick={() => choose(null)}>
                {t("Back to matchmaking")}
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
                  {t("Casual")}
                </button>
                <button
                  className={rated ? "active" : ""}
                  onClick={() => R(true)}
                >
                  {t("Rated")}
                </button>
              </div>
              <p>
                {rated
                  ? "Play a signed-in opponent near your rating. Elo changes after a result."
                  : detail(pageIndex === 3 ? 3 : 1)}
              </p>
              {rated && !profile?.member ? (
                <a className="exit primary" href={login} target="_top">
                  {t("Sign in")} · {t("Rated")}
                </a>
              ) : (
                <button
                  className={pageIndex === 3 ? "" : "primary"}
                  disabled={pending || !profile}
                  onClick={() => send("join")}
                >
                  <UsersRound />
                  {t("Find opponent")}
                </button>
              )}
              {!rated ? (
                <button
                  disabled={pending || !profile}
                  className={pageIndex === 3 ? "primary" : ""}
                  onClick={() => send("invite")}
                >
                  <Link2 />
                  {t("Invite a friend")}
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
                {t("World rankings")}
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
        label={c === m.color ? t("You") : c === "w" ? m.white : m.black}
        hot={hot}
        check={!preview && g.inCheck()}
        history={moves.slice(0, review ?? moves.length)}
        clock={
          <ClockValue
            hot={hot}
            received={m.received}
            ms={m[c + "c"] - (hot ? m.elapsed : 0)}
          />
        }
        style={settings.style}
        rating={m.rated ? m[c + "r"] : null}
      />
    );
  }
  const repeat = (action) => send("rematch", { action, stream: true });
  const rematchControls = canRepeat ? (
    <div className="repeatMatch">
      {m.rematch ? (
        <span role="status">
          {t(m.rematch === m.color ? "Rematch sent" : "Rematch offered")}
        </span>
      ) : null}
      <div>
        {!m.rematch && (
          <button
            className="again"
            disabled={pending || offline}
            onClick={() => repeat("offer")}
          >
            {t("Rematch")}
          </button>
        )}
        {m.rematch && m.rematch !== m.color && (
          <button
            className="again"
            disabled={pending || offline}
            onClick={() => repeat("accept")}
          >
            {t("Accept rematch")}
          </button>
        )}
        {m.rematch && (
          <button
            disabled={pending || offline}
            onClick={() => repeat(m.rematch === m.color ? "cancel" : "decline")}
          >
            {t(m.rematch === m.color ? "Cancel" : "Decline")}
          </button>
        )}
      </div>
      <small>
        {t("Casual")} · {t("Switch sides")}
      </small>
    </div>
  ) : m.rematch === "closed" ? (
    <small role="status">{t("Rematch closed")}</small>
  ) : null;
  function lobby() {
    if (pending) return;
    if (canRepeat && m.rematch) {
      api("rematch", {
        game: m.id,
        action: m.rematch === m.color ? "cancel" : "decline",
        stream: true,
      }).catch(() => {});
    }
    busy.current?.controller.abort();
    busy.current = null;
    Set(null);
    setSheet(null);
    minimize(false);
    setReceipt(null);
    current.current = null;
    V(null);
    refresh();
  }
  const allowed = live && m.color === g.turn() && !pending && !interrupted;
  return (
    <>
      <div className={live ? "boardArea liveBoard" : "boardArea"}>
        {seat(flip ? "w" : "b")}
        <div className="matchSurface">
          <Board
            {...settings}
            flip={flip}
            game={preview?.board || show}
            last={preview?.move || last}
            outcome={
              review === null &&
              m.result && {
                reason: m.reason?.split(" · ")[0],
                winner: m.result,
                side: m.color,
                again: lobby,
                label: t("Play another"),
                extra: rematchControls,
                pending,
              }
            }
            reservePremove={settings.premoves && live}
            premoveSide={
              settings.premoves &&
              !interrupted &&
              live &&
              !pending &&
              !preview &&
              !confirm &&
              m.color
            }
            open={allowed && !preview}
            play={(v) => {
              if (busy.current && busy.current.op !== "poll") return;
              const board = new Chess(g.fen());
              const move = board.move(v);
              if (!move.san.endsWith("#"))
                sound(move.captured ? "capture" : "move");
              uncertain.current = {
                id: m.id,
                ply: m.moves.length,
                lan: move.lan,
              };
              setReceipt(null);
              Preview({ board, move });
              send("move", { from: v.from, to: v.to, promotion: v.promotion });
            }}
          />
          {showDraw && (
            <DrawCard
              disabled={pending || interrupted}
              close={() => minimize(true)}
              answer={send}
            />
          )}
        </div>
        {seat(flip ? "b" : "w")}
        <div className="matchTools">
          {live && statusLine}
          <Controls paint={paint} flip={() => F(!flip)} />
        </div>
      </div>
      <aside className={live ? "panel livePanel" : "panel"}>
        <span className="kicker">
          {m.mode} · {m.rated ? t("Rated") : t("Casual")}
        </span>
        <h2>
          {m.result
            ? m.result === "draw"
              ? t("Draw")
              : m.result === m.color
                ? t("You won")
                : t("You lost")
            : !preview && g.turn() === m.color
              ? t("Your move")
              : t("Opponent’s move")}
        </h2>
        {live && (
          <div className="moveSummary" aria-live="polite">
            {m.draw || m.declined ? (
              <span className="drawReceipt">
                {m.draw === m.color ? <CheckCheck /> : <Handshake />}
                {t(
                  m.declined
                    ? "Draw declined"
                    : incomingDraw
                      ? "Draw offer"
                      : "Draw offered",
                )}
              </span>
            ) : (
              <bdi dir="ltr">
                {last
                  ? Math.ceil(moves.length / 2) +
                    (last.color === "w" ? ". " : "… ") +
                    last.san
                  : groups[m.mode]}
              </bdi>
            )}
          </div>
        )}
        <Chat
          compact={compact && live}
          sheet={sheet}
          setSheet={setSheet}
          key={m.id}
          game={m}
          room={stream.current}
          notify={(chat) => {
            if (current.current?.id === m.id) {
              current.current = {
                ...current.current,
                chat: newestChat(current.current.chat, chat),
              };
              Set(current.current);
            }
          }}
        />
        {m.result ? (
          <>
            <p>
              {m.reason?.split(" · ").map(t).join(" · ")}
              {m.rated
                ? " · " + (m.delta >= 0 ? "+" : "") + m.delta + " Elo"
                : ""}
            </p>
            <History
              finished
              history={moves}
              side={m.color}
              game={g}
              review={review}
              setReview={V}
              fork={() => fork(show.fen())}
            />
            <div className="repeatRail">{rematchControls}</div>
            <button className="primary" disabled={pending} onClick={lobby}>
              {t("Play another")}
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
          <MatchActions
            game={m}
            moves={moves}
            compact={compact}
            disabled={pending || interrupted}
            sheet={sheet}
            setSheet={setSheet}
            send={send}
            resign={() => C(true)}
            reopen={() => minimize(false)}
          />
        )}
        {error && <p role="alert">{error}</p>}
      </aside>
      {confirm && live && (
        <Frame title="Resign match?" close={() => C(false)}>
          <p>Your opponent will win this match.</p>
          <button
            disabled={interrupted || pending || !live}
            onClick={() => {
              C(false);
              send("resign");
            }}
          >
            {t("Resign")}
          </button>
        </Frame>
      )}
    </>
  );
}
