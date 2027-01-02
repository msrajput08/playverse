import { dimension } from "./metrics";
import { useAdBreak } from "./useAdBreak.js";
import { origin, preview } from "./frontend";
import { Dashboard, useFriends } from "./Dashboard";
import { watchAccount, hasLogin } from "./ui";
import { appendPgn } from "./motion";
import { EmbedCode } from "./EmbedCode";
import {
  portal,
  standalone,
  widget,
  skin,
  connectWidget,
  link as pathFor,
} from "./surface";
import { AnalyticsChoice } from "./AnalyticsChoice";
import { initMetrics } from "./metrics";
import { track } from "./locale";
import Race from "./Race";
import { languages, guide } from "./catalog";
import {
  lang,
  pageIndex,
  local,
  remote,
  liveSite,
  name,
  detail,
  t,
} from "./locale";
const idx = Math.max(0, pageIndex);
const defaultMode = [
  "play",
  "online",
  "play",
  "online",
  "play",
  "ladder",
  "ladder",
  "deep",
  "daily",
  "play",
  "play",
  "challenge",
][idx];
const defaultGameKey = [2, 4, 9, 10].includes(idx) ? "game-" + idx : "game";
function preset() {
  return start(idx !== 9, idx === 10 ? 0 : 2);
}
const sponsor = document.getElementById("game-sponsor");
function placeSponsor(host) {
  if (!host || !sponsor || sponsor.parentElement === host) return;
  host.append(sponsor);
  sponsor.hidden = false;
}
const languageLinks = guide(lang, idx, pathFor, standalone);
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
import { useState, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { Chess } from "chess.js";
import {
  Timer,
  Bot,
  UsersRound,
  Globe2,
  Puzzle as Jigsaw,
  Trophy,
  Volume2,
  VolumeX,
  UserRound,
  ArrowRight,
  Play,
  SlidersHorizontal,
  CalendarDays,
  Shuffle,
  RotateCcw,
  ChevronDown,
  Swords,
  Box,
  Layers,
  Palette,
} from "lucide-react";
import { Piece, Board, status } from "./Board";
import {
  Seat,
  Frame,
  Appearance,
  History,
  api,
  Controls,
  fromMove,
  day,
  textSide,
} from "./ui";
import Online, { Rankings } from "./Online";
import Puzzle from "./Puzzle";
import { read, save, sound } from "./tools";
import { search, warmEngine } from "./fish";
import "@fontsource-variable/outfit";
import "@fontsource-variable/manrope";
import "./style.css";
import "./live.css";
import "./dashboard.css";
const guestBuild =
  standalone || preview || (import.meta.env.MODE === "guest" && !remote);
const legacyLogin = import.meta.env.PORTAL
  ? ""
  : (remote || guestBuild ? liveSite : "") +
    "/signin-with-chatgpt?return_to=" +
    encodeURIComponent(local(0));
function accountURL(mode = "login", rated = false) {
  const params = new URLSearchParams({ mode, lang, page: String(idx) });
  if (rated) params.set("rated", "1");
  const hash = rated ? "#online" : location.hash;
  // Do not send an invitation fragment to the server or a third party.
  return origin + "/account/?" + params + hash;
}
const signIn = standalone ? "" : accountURL();
const levels = [
  "First steps",
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
  "Master",
].map(t);
const empty = { wins: 0, solved: 0, level: 1, deep: 0 };
function start(bot = true, skill = 2, color = "w", fen) {
  const side = color === "random" ? (Math.random() < 0.5 ? "b" : "w") : color;
  return { bot, skill, side, flip: side === "b", fen, started: !!fen, pgn: "" };
}
function storeFinished(state, g, result) {
  if (state.fen || state.archived) return;
  const entry = {
    ...state,
    pgn: g.pgn(),
    archived: true,
    date: Date.now(),
    result,
  };
  save(
    "recent",
    [entry, ...read("recent", []).filter((v) => v.pgn !== entry.pgn)].slice(
      0,
      20,
    ),
  );
}
function restore(game) {
  const g = new Chess(game.fen);
  if (game.pgn) g.loadPgn(game.pgn);
  return g;
}
function Local({
  gameKey,
  initial,
  settings,
  paint,
  go,
  profile,
  fork,
  stats,
  progress,
}) {
  const [state, update] = useState(initial),
    [g, G] = useState(() => restore(initial)),
    [review, V] = useState(null),
    [hint, H] = useState(""),
    [retry, R] = useState(0),
    [err, E] = useState(false),
    [ask, A] = useState(false);
  const { bot, skill, side, flip, started } = state,
    [computer, B] = useState(bot),
    [strength, L] = useState(skill),
    [color, C] = useState(side);
  const [hist, setHistory] = useState(() => g.history({ verbose: true })),
    over = useMemo(() => status(g), [g, state.pgn]),
    turn = g.turn(),
    thinking = started && !over && bot && turn !== side;
  useAdBreak(!!over && !state.fen && !state.archived);
  const show =
    review === null
      ? g
      : new Chess(review ? hist[review - 1].after : state.fen);
  const last = hist[(review ?? hist.length) - 1];
  if (over)
    g.header(
      "Result",
      g.isCheckmate() ? (turn === "w" ? "0-1" : "1-0") : "1/2-1/2",
    );
  function set(st) {
    update(st);
    save(gameKey, st);
  }
  function commit(moved) {
    V(null);
    H("");
    E(false);
    const result = status(g);
    if (result) {
      g.header(
        "Result",
        g.isCheckmate() ? (g.turn() === "w" ? "0-1" : "1-0") : "1/2-1/2",
      );
      if (!state.fen && !state.archived)
        track("game_complete", bot ? "computer" : "local");
      storeFinished(state, g, result);
    }
    setHistory(moved ? [...hist, moved] : g.history({ verbose: true }));
    set({ ...state, pgn: appendPgn(g, state.pgn, moved), started: true });
  }
  function play(m) {
    const moved = g.move(m);
    sound(
      moved.san.endsWith("#") ? "mate" : moved.captured ? "capture" : "move",
    );
    if (bot && !state.fen && moved.color === side && g.isCheckmate())
      progress({ ...stats, wins: stats.wins + 1 });
    commit(moved);
  }
  function undo() {
    g.undo();
    if (bot && g.turn() !== side) g.undo();
    commit();
  }
  function resume() {
    const source = state.returnTo;
    if (!source) return;
    set(source);
    const restored = restore(source);
    G(restored);
    setHistory(restored.history({ verbose: true }));
    V(null);
    H("");
    E(false);
    A(false);
    B(source.bot);
    L(source.skill);
    C(source.side);
  }
  function launch() {
    window.pvPlatform?.betweenRounds?.();
    track("game_started", computer ? "computer" : "local");
    if (computer) dimension("difficulty", String(strength + 1));
    const fresh = start(computer, strength, computer ? color : "w");
    window.scrollTo({ top: 0, behavior: "smooth" });
    set({ ...fresh, started: true });
    G(new Chess());
    setHistory([]);
    V(null);
    H("");
    E(false);
    A(false);
  }
  const picking = ask || !started;
  useEffect(() => {
    if ((picking ? computer : bot) && (!over || picking)) warmEngine();
  }, [computer, bot, picking, over]);
  const [paused, setPaused] = useState(!!window.pvPlatform?.paused);
  useEffect(() => {
    if (!portal) return;
    const onPause = () => setPaused(window.pvPlatform.paused);
    addEventListener("pv-pause", onPause);
    return () => removeEventListener("pv-pause", onPause);
  }, []);
  useEffect(() => {
    if (portal)
      window.pvPlatform.activity(
        started && !ask && !over && review === null ? "start" : "stop",
      );
    return () => {
      if (portal) window.pvPlatform.activity("stop");
    };
  }, [started, ask, over, review]);
  useEffect(() => {
    if (!thinking && hint !== "...") return;
    if (ask || paused) return;
    const weakest = thinking && skill < 2;
    if (weakest && Math.random() < (skill === 0 ? 0.78 : 0.35)) {
      const options = g.moves({ verbose: true });
      const timer = setTimeout(
        () => play(options[Math.floor(Math.random() * options.length)]),
        95,
      );
      return () => clearTimeout(timer);
    }
    return search(
      g.fen(),
      thinking ? [0, 0, 3, 8, 14, 20][skill] : 18,
      thinking ? [70, 95, 125, 180, 245, 350][skill] : 220,
      (m) => {
        if (!m) {
          E(true);
          H("");
          return;
        }
        if (thinking) play(fromMove(m));
        else H(m);
      },
    );
  }, [g, state.pgn, thinking, hint, retry, ask, paused]);
  function seat(c) {
    const preview = !started && computer,
      cpu = !started
        ? preview && c !== (color === "b" ? "b" : "w")
        : bot && c !== side;
    return (
      <Seat
        side={c}
        kind={cpu ? "bot" : "human"}
        label={
          cpu
            ? "Stockfish"
            : (!started ? computer : bot)
              ? profile?.member
                ? profile.alias
                : t("You")
              : textSide(c)
        }
        rating={
          cpu
            ? t("Level") +
              " " +
              ((!started ? strength : skill) + 1) +
              " · " +
              levels[!started ? strength : skill]
            : (!started ? computer : bot)
              ? profile?.member
                ? "Signed in"
                : t("Guest")
              : t("Local player")
        }
        history={hist.slice(0, review ?? hist.length)}
        hot={!over && review === null && turn === c}
        thinking={thinking}
        check={g.inCheck()}
        style={settings.style}
      />
    );
  }
  const config = (
    <>
      <div className="split">
        <h2>{t("New game")}</h2>
        <button className="icon" title={t("Appearance")} onClick={paint}>
          <SlidersHorizontal />
        </button>
      </div>
      {gameKey === "portal-local" ? (
        <div className="kicker">
          <UsersRound />
          {t("Pass & play")}
        </div>
      ) : (
        <div className="tabs">
          <button onClick={() => B(true)} className={computer ? "active" : ""}>
            <Bot />
            {t("Computer")}
          </button>
          <button
            onClick={() => (portal ? go("local") : B(false))}
            className={!computer ? "active" : ""}
          >
            <UsersRound />
            {t("Pass & play")}
          </button>
        </div>
      )}
      {computer ? (
        <>
          <section>
            <div className="split">
              <h4>{t("Difficulty")}</h4>
              <b className="lime">{levels[strength]}</b>
            </div>
            <div className="steps">
              {levels.map((name, i) => (
                <button
                  key={i}
                  onClick={() => L(i)}
                  title={name}
                  aria-label={t("Level") + " " + (i + 1) + " " + name}
                  aria-pressed={i === strength}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h4>{t("Play as")}</h4>
            <div className="sides">
              {["w", "random", "b"].map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    C(c);
                    if (!started) set({ ...state, flip: c === "b" });
                  }}
                  aria-pressed={c === color}
                >
                  {c === "random" ? <Shuffle /> : <Piece type="k" color={c} />}
                  {c === "random" ? t("Random") : textSide(c)}
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <p>{detail(9)}</p>
      )}
      <button className="primary" onClick={launch}>
        <Play fill="currentColor" />
        {t("Start game")}
      </button>
    </>
  );
  const daily = stats.daily;
  return (
    <>
      <div className="boardArea">
        {seat(flip ? "w" : "b")}
        <Board
          game={show}
          outcome={
            !picking &&
            over &&
            review === null && {
              winner: g.isCheckmate() ? (turn === "w" ? "b" : "w") : "draw",
              side: bot ? side : null,
              again: state.fen || state.archived ? null : launch,
            }
          }
          {...settings}
          flip={flip}
          premoveSide={
            settings.premoves &&
            started &&
            bot &&
            !ask &&
            !over &&
            !paused &&
            !err &&
            review === null &&
            side
          }
          open={
            !over &&
            !thinking &&
            review === null &&
            !ask &&
            (started || !computer || color === "w")
          }
          play={(m) => {
            if (!started) {
              H("");
              E(false);
              if (computer && color !== "w") {
                launch();
                return;
              }
              const fresh = start(computer, strength, "w");
              track("game_started", computer ? "computer" : "local");
              if (computer) dimension("difficulty", String(strength + 1));
              fresh.flip = flip;
              setHistory([g.move(m)]);
              sound();
              set({ ...fresh, started: true, pgn: g.pgn() });
              return;
            }
            play(m);
          }}
          hint={hint}
          last={last}
        />
        {seat(flip ? "b" : "w")}
        <Controls
          flip={() => set({ ...state, flip: !flip })}
          paint={paint}
          undo={
            !over &&
            review === null &&
            hist.length > (bot && side === "b" ? 1 : 0)
              ? undo
              : null
          }
          hint={
            !over && !thinking && review === null && hint !== "..."
              ? () => {
                  E(false);
                  H("...");
                }
              : null
          }
        />
      </div>
      <div className="rail">
        <aside className="panel">
          {picking ? (
            <>
              {config}
              {!ask && !standalone && (
                <button className="onlineAction" onClick={() => go("online")}>
                  <Globe2 />
                  {t("Play online")}
                  <ArrowRight />
                </button>
              )}
              {ask && (
                <button onClick={() => A(false)}>{t("Back to game")}</button>
              )}
            </>
          ) : (
            <>
              <div className="kicker">
                <Swords />
                {state.fen
                  ? "What if?"
                  : bot
                    ? t("Computer")
                    : t("Pass & play")}
              </div>
              <h2>
                {review !== null
                  ? t("Game review")
                  : over ||
                    (thinking
                      ? t("Thinking…")
                      : !bot
                        ? textSide(turn) + " " + t("to move")
                        : g.inCheck()
                          ? "You’re in check"
                          : t("Your move"))}
              </h2>
              {state.returnTo && (
                <button className="returnGame" onClick={resume}>
                  Return to original game
                </button>
              )}
              <History
                history={hist}
                pgn={state.pgn}
                finished={!!over}
                side={bot ? side : null}
                game={g}
                review={review}
                setReview={(v) => {
                  H("");
                  V(v);
                }}
                fork={() => fork(show.fen())}
              />
              <button
                className="primary"
                onClick={() => {
                  window.pvPlatform?.betweenRounds?.();
                  A(true);
                  H("");
                }}
              >
                <RotateCcw />
                {t("New game")}
              </button>
            </>
          )}
          {hint && (
            <div className="notice">
              {hint === "..."
                ? "Looking for a move…"
                : "Try " + hint.slice(0, 2) + " → " + hint.slice(2)}
            </div>
          )}
          {err && (
            <button
              onClick={() => {
                E(false);
                if (!thinking) H("...");
                R(retry + 1);
              }}
            >
              Engine unavailable · Retry
            </button>
          )}
        </aside>
        <button className="daily" onClick={() => go("daily")}>
          <span className="kicker">
            <CalendarDays />
            {t("Daily challenge")}
          </span>
          <strong>{t("Daily Five")}</strong>
          <span>
            {daily?.day === day() ? daily.list.length : 0} / 5 {t("solved")}{" "}
            <ArrowRight />
          </span>
        </button>
        <a className="duel" href={pathFor(lang, 11)}>
          <Timer />
          {name(11)}
          <ArrowRight />
        </a>
      </div>
    </>
  );
}
function Account({
  profile,
  stats,
  login,
  replay,
  locked,
  localReplay,
  social,
  rename,
  play,
}) {
  const [games, S] = useState(null),
    [failure, Fail] = useState(false);
  useEffect(() => {
    if (profile)
      api("history")
        .then(S)
        .catch(() => Fail(true));
  }, [profile]);
  const history = (
    <>
      <h4>{t("Finished on this device")}</h4>
      <Recents locked={locked} open={localReplay} />
      <h4>{t("Online history")}</h4>
      {games?.length ? (
        games.map((m) => (
          <button
            className="gameRow"
            key={m.id}
            disabled={locked}
            onClick={() => replay(m.id)}
          >
            <b>
              {m.mode}
              <small>{new Date(m.updated).toLocaleDateString()}</small>
            </b>{" "}
            {m.reason} ·{" "}
            {m.result === "draw"
              ? t("Draw")
              : m.result === (m.light ? "w" : "b")
                ? "Win"
                : "Loss"}
            <ArrowRight />
          </button>
        ))
      ) : (
        <p>
          {failure
            ? "Could not load your history. Open your profile again to retry."
            : !games
              ? "Loading games…"
              : "No completed online matches yet."}
        </p>
      )}
    </>
  );
  if (profile?.member)
    return (
      <Dashboard
        {...{ profile, stats, locked, social, rename, play }}
        logout={
          remote
            ? accountURL("logout")
            : "/signout-with-chatgpt?return_to=" +
              encodeURIComponent(local(0) + "?signedOut=1")
        }
      >
        {history}
      </Dashboard>
    );
  return (
    <>
      <p>
        Play freely as a guest. Sign in to sync future puzzle totals, ladder
        progress and computer wins, and enter rated games.
      </p>
      <div className="facts">
        {["Level", "Solved", "Bot wins"].map((v, i) => (
          <span key={v}>
            <b>{[stats.level, stats.solved, stats.wins][i]}</b>
            {t(v)}
          </span>
        ))}
      </div>
      {locked ? (
        <p>Finish the match or cancel matchmaking before changing accounts.</p>
      ) : (
        <>
          <a className="primary exit" target="_top" href={login}>
            {t("Sign in")} · {t("Email")}
          </a>
          <a className="exit" target="_top" href={accountURL("register")}>
            {t("Create account")}
          </a>
          {!remote && (
            <a className="exit" target="_top" href={legacyLogin}>
              {t("Existing account")}
            </a>
          )}
        </>
      )}
      {history}
    </>
  );
}
function Recents({ locked, open }) {
  const list = read("recent", []);
  if (!list.length)
    return (
      <p>
        Finish a game against Stockfish or a friend on this board to save it
        here.
      </p>
    );
  return (
    <div className="recents">
      {list.map((v) => (
        <button
          key={v.date}
          className="gameRow"
          disabled={locked}
          onClick={() => open(v)}
        >
          <b>
            {v.bot ? "Bot " + (v.skill + 1) : "Local"}
            <small>{new Date(v.date).toLocaleDateString()}</small>
          </b>
          {v.result}
          <ArrowRight />
        </button>
      ))}
    </div>
  );
}
function page() {
  const target = location.hash.slice(1) || defaultMode;
  if (portal && target === "local") return "local";
  if (standalone && (target === "online" || target.startsWith("invite=")))
    return "play";
  if (["daily", "ladder", "deep"].includes(target)) return "puzzles";
  if (target === "online" || target.startsWith("invite=")) return "online";
  if (target === "challenge" || target.startsWith("v1-")) return "challenge";
  return "play";
}
function App() {
  useEffect(watchAccount, []);
  const [tab, T] = useState(page),
    [settings, setSettings] = useState(() => ({
      three: false,
      ...read("appearance", { skin: 2, style: 0, layout: 0 }),
      ...(standalone ? { three: idx === 2 } : idx === 2 ? { three: true } : {}),
      ...(widget && skin >= 0 ? { skin } : {}),
    })),
    [modal, M] = useState(""),
    [profile, P] = useState(null),
    [stats, S] = useState(() => ({
      ...empty,
      daily: read("daily", null),
      deep: read("deep", 0),
      ...read("stats-guest", empty),
    })),
    [audio, U] = useState(() => read("audio", true)),
    [locked, K] = useState(false),
    [select, Q] = useState(null),
    [rev, R] = useState(0),
    [warn, W] = useState("");
  // Keep a separate seat for shared-device games without replacing a bot match.
  const gameKey = tab === "local" ? "portal-local" : defaultGameKey;
  const [targetFriend, setTargetFriend] = useState(null);
  const social = useFriends(profile?.member, modal === "account");
  const [seen, Seen] = useState(() => new Set(read("seen-guest", []))),
    [syncing, Syncing] = useState(!guestBuild);
  useEffect(() => {
    if (!profile?.member) return;
    const refreshName = (e) => {
      if (e.key !== "pv2-renamed") return;
      api("profile")
        .then((p) =>
          P((old) =>
            old?.member && old.cacheKey === p.cacheKey
              ? { ...old, alias: p.alias }
              : old,
          ),
        )
        .catch(() => {});
    };
    window.addEventListener("storage", refreshName);
    return () => window.removeEventListener("storage", refreshName);
  }, [profile?.member]);
  const checking = !profile && (syncing || hasLogin);
  useEffect(() => () => window.pvPlatform?.activity("stop"), [tab]);
  const [fallback, Fallback] = useState(false);
  useEffect(() => {
    function downgrade() {
      Fallback(true);
      setSettings((old) => ({ ...old, three: false }));
    }
    window.addEventListener("table-unavailable", downgrade);
    return () => window.removeEventListener("table-unavailable", downgrade);
  }, []);
  function appearance(s) {
    setSettings(s);
    save("appearance", s);
  }
  const paint = () => M("paint"),
    rank = () =>
      guestBuild
        ? window.location.assign(liveSite + local(0) + "#rankings")
        : M("rank"),
    login = accountURL();
  function go(target, id = null, friend = null) {
    if (locked) return;
    if (standalone && target === "online") return;
    if (guestBuild && target === "online")
      return window.location.assign(liveSite + local(0) + "#online");
    M("");
    setTargetFriend(friend);
    if (friend || target.startsWith("invite=") || targetFriend) R((v) => v + 1);
    Q(id);
    history.replaceState(null, "", "#" + target);
    T(page());
  }
  async function refresh(auto = false) {
    try {
      const p = await api("profile");
      P(p);
      W("");
      if (auto && location.hash === "#dashboard" && !p.active) {
        M("account");
        history.replaceState(null, "", "#play");
      }
      if (auto && p.active) {
        R((v) => v + 1);
        go("online");
      }
      const seenKey = "seen-" + (p.member ? p.cacheKey || p.alias : "guest");
      const consumed = new Set(read(seenKey, []));
      const outstanding = new Set(consumed);
      const local = read(
        "stats-" + (p.member ? p.cacheKey || p.alias : "guest"),
        empty,
      );
      const merged = Object.fromEntries(
        Object.keys(empty).map((k) => [
          k,
          Math.max(local[k] ?? empty[k], p.progress[k] || 0),
        ]),
      );
      const a = local.daily || (!p.member ? read("daily", null) : null),
        b = p.progress.daily;
      if (!p.member) merged.deep = Math.max(merged.deep, read("deep", 0));
      const daily = [a, b]
        .filter((d) => d?.day === day())
        .sort(
          (x, y) =>
            y.list.length - x.list.length ||
            Number(y.missed) - Number(x.missed),
        )[0];
      if (daily) merged.daily = daily;
      save("stats-" + (p.member ? p.cacheKey || p.alias : "guest"), merged);
      S(merged);
      // The authenticated seat and totals are usable even during a history outage.
      if (auto) Seen(new Set(consumed));
      if (p.member && auto) {
        let cursor;
        do {
          const batch = await api("seen", { cursor });
          batch.keys.forEach((k) => {
            consumed.add(k);
            outstanding.delete(k);
          });
          cursor = batch.next;
        } while (cursor);
        save(seenKey, [...consumed]);
      }
      if (auto) Seen(consumed);

      if (auto && location.hash === "#rankings" && !p.active) {
        M("rank");
        history.replaceState(null, "", "#play");
      }
      if (
        p.member &&
        ((daily && daily !== b) ||
          Object.keys(empty).some(
            (k) => merged[k] > (p.progress[k] || empty[k]),
          ))
      )
        await api("save", merged);
      // Retry board history writes that were interrupted during the last session.
      if (p.member && auto)
        for (const puzzle of outstanding)
          await api("save", { ...merged, puzzle });
    } catch {
      W("Sync unavailable · Retry");
    } finally {
      Syncing(false);
    }
  }
  useEffect(() => {
    const navigate = () => {
      if (locked) {
        history.replaceState(null, "", "#online");
        return;
      }
      if (location.hash === "#dashboard") {
        M("account");
        history.replaceState(null, "", "#" + tab);
        return;
      }
      M("");
      setTargetFriend(null);
      Q(null);
      R((v) => v + 1);
      T(page());
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [locked, tab]);
  useEffect(() => {
    if (!portal) {
      initMetrics();
      if (!widget) import("./install");
    }
    if (widget)
      return connectWidget((skin) => setSettings((old) => ({ ...old, skin })));
    if (portal) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => window.pvPlatform.ready()),
      );
      return;
    }
    if (
      !guestBuild &&
      !remote &&
      location.origin === liveSite &&
      new URLSearchParams(location.search).get("signedOut") === "1"
    ) {
      location.replace(origin + local(0) + "?signedOut=1");
      return;
    }
    if (!guestBuild) refresh(true);
    else if (tab === "online")
      window.location.replace(
        liveSite + local(0) + (location.hash || "#online"),
      );
  }, []);
  function progress(value, puzzle) {
    if (puzzle) {
      const key =
        "seen-" +
        (profile?.member ? profile.cacheKey || profile.alias : "guest");
      const next = new Set([...read(key, []), ...seen, puzzle]);
      save(key, [...next]);
      Seen(next);
    }
    S(value);
    save(
      "stats-" +
        (profile?.member ? profile.cacheKey || profile.alias : "guest"),
      value,
    );
    if (profile?.member)
      api("save", { ...value, puzzle }).catch(() => W("Sync failed · Retry"));
  }
  function localReplay(next) {
    const current = read(defaultGameKey, preset());
    const back = current.returnTo || current;
    save(defaultGameKey, { ...next, returnTo: back.started ? back : null });
    R(rev + 1);
    go("play");
  }
  function fork(fen) {
    localReplay(start(true, 2, new Chess(fen).turn(), fen));
  }
  const common = { settings, paint, stats, progress, go, profile, fork };
  return (
    <div
      className={
        "layout" +
        settings.layout +
        " " +
        [0, 1, 2].map((i) => (settings["hide" + i] ? "hide" + i : "")).join(" ")
      }
    >
      <header>
        <div className="head">
          <a className="brand" href={locked ? undefined : pathFor(lang, 0)}>
            <span>
              <Piece type="n" color="b" style={1} />
            </span>
            Playverse<b>Chess</b>
          </a>
          <nav>
            {[
              ["play", "Play", Swords],
              ...(portal ? [["local", "Pass & play", UsersRound]] : []),
              ["puzzles", "Puzzles", Jigsaw],
              ["online", "Online", Globe2],
            ]
              .filter(([id]) => !standalone || id !== "online")
              .map(([id, v, Icon]) => (
                <button
                  className={tab === id ? "on" : ""}
                  key={id}
                  onClick={() => go(id === "puzzles" ? "daily" : id)}
                  disabled={locked && tab !== id}
                >
                  <Icon />
                  {t(v)}
                </button>
              ))}
            {!standalone && (
              <button onClick={rank}>
                <Trophy />
                {t("Rankings")}
              </button>
            )}
          </nav>
          <div className="tools">
            <select
              title="Language"
              className="language"
              value={lang}
              aria-label="Language"
              disabled={locked}
              onChange={(e) =>
                location.assign(pathFor(e.target.value, idx) + location.hash)
              }
            >
              {Object.entries(languages).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
            <button
              className="dimension"
              title="Switch board view"
              onClick={() => {
                Fallback(false);
                appearance({ ...settings, three: settings.three === false });
              }}
            >
              {settings.three === false ? <Layers /> : <Box />}
              {settings.three === false ? "2D" : "3D"}
            </button>
            <button
              className="icon"
              aria-label="Toggle sound"
              onClick={() => {
                U(!audio);
                save("audio", !audio);
                if (!audio) sound();
              }}
            >
              {audio ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="icon"
              aria-label={t("Appearance")}
              onClick={paint}
            >
              <Palette />
            </button>
            <button
              disabled={checking && !warn}
              title={profile?.member ? t("Player dashboard") : undefined}
              aria-label={
                checking
                  ? t("Reconnecting…")
                  : profile?.member
                    ? t("Account")
                    : t("Guest")
              }
              className="avatar"
              onClick={() => (checking ? refresh(true) : M("account"))}
            >
              <UserRound />
              {checking ? "…" : profile?.member ? t("Account") : t("Guest")}
              {!!social.count && (
                <span className="pvCount">{social.count}</span>
              )}
              <ChevronDown />
            </button>
          </div>
        </div>
      </header>
      {fallback && (
        <button className="warn" onClick={() => Fallback(false)}>
          {t("3D requires WebGL 2. Playing in 2D · Dismiss")}
        </button>
      )}
      {warn && (
        <button className="warn" onClick={() => refresh(true)}>
          {warn}
        </button>
      )}
      <main>
        {tab === "challenge" ? (
          <Race {...common} key={rev} />
        ) : tab === "online" && !profile && remote && warn ? (
          <aside className="panel">
            <p>{warn}</p>
            <button className="primary" onClick={() => refresh(true)}>
              {t("Refresh")}
            </button>
          </aside>
        ) : tab === "online" ? (
          <Online
            key={select || "queue" + rev}
            {...common}
            {...{
              refresh,
              rank,
              login: accountURL("login", true),
              select,
              targetFriend,
              active: profile?.active,
              lock: K,
            }}
          />
        ) : tab === "puzzles" ? (
          syncing ? (
            <aside className="panel">Loading your puzzle history…</aside>
          ) : (
            <Puzzle {...common} seen={seen} />
          )
        ) : (
          <Local
            key={gameKey + ":" + rev}
            gameKey={gameKey}
            initial={read(gameKey, tab === "local" ? start(false) : preset())}
            {...common}
          />
        )}
        {!standalone && sponsor && (
          <div className="game-ad-space" hidden={!!modal} ref={placeSponsor} />
        )}
      </main>
      {!locked && !portal && (remote || widget) && <AnalyticsChoice />}
      {!widget && !locked && (
        <div dangerouslySetInnerHTML={{ __html: languageLinks }} />
      )}
      {!portal && !locked && window === top && <EmbedCode />}
      <footer>
        Playverse Chess <span>·</span>{" "}
        {portal ? (
          <a href="./engine/SOURCE.txt">Stockfish 17.1 source</a>
        ) : (
          <a
            href="https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f"
            target="_blank"
            rel="noreferrer"
          >
            Stockfish 17.1 source
          </a>
        )}{" "}
        <a href={import.meta.env.BASE_URL + "engine/COPYING.txt"}>GPL-3.0</a>
        <a href={import.meta.env.BASE_URL + "engine/NOTICES.txt"}>Licenses</a>
      </footer>
      {modal === "paint" ? (
        <Appearance
          settings={settings}
          set={(x) => {
            setSettings(x);
            save("appearance", x);
          }}
          close={() => M("")}
        />
      ) : (
        modal && (
          <Frame
            title={
              modal === "rank"
                ? t("World rankings")
                : profile?.member
                  ? t("Player dashboard")
                  : profile?.alias || "Guest"
            }
            close={() => M("")}
          >
            {guestBuild ? (
              <>
                <p>Local progress on this device</p>
                <p>
                  {t("Level")} {stats.level} · {stats.solved} solved ·{" "}
                  {stats.wins} computer wins
                </p>
                <Recents open={localReplay} />
                {!standalone && (
                  <>
                    <p>
                      Sign in on the Playverse game server for rated games and
                      synced practice. Your guest history stays here.
                    </p>
                    <a className="primary exit" href={signIn} target="_top">
                      {t("Sign in")}
                    </a>
                  </>
                )}
              </>
            ) : modal === "rank" ? (
              <Rankings profile={profile} />
            ) : (
              <Account
                {...{ profile, stats, login, locked, social }}
                rename={(patch) => P((old) => ({ ...old, ...patch }))}
                play={(row) =>
                  row.invite
                    ? go("invite=" + row.invite)
                    : go("online", null, row)
                }
                localReplay={localReplay}
                replay={(id) => go("online", id)}
              />
            )}
            {locked && !portal && (remote || widget) && <AnalyticsChoice />}
          </Frame>
        )
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
