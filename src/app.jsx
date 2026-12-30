import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Chess } from "chess.js";
import {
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
import { search } from "./fish";
import "@fontsource-variable/outfit";
import "@fontsource-variable/manrope";
import "./style.css";
const guestBuild =
  import.meta.env.MODE === "guest" ||
  location.hostname === "playverse.minty-12-shar.workers.dev";
const liveSite = "https://playverse-arcade.corkynashi128.chatgpt.site/";
const signIn =
  (guestBuild ? liveSite : "/") + "signin-with-chatgpt?return_to=%2F";
const levels = [
  "First steps",
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
  "Master",
];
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
  const hist = g.history({ verbose: true }),
    over = status(g),
    turn = g.turn(),
    thinking = started && !over && bot && turn !== side;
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
    save("game", st);
  }
  function commit() {
    V(null);
    H("");
    E(false);
    const result = status(g);
    if (result) {
      g.header(
        "Result",
        g.isCheckmate() ? (g.turn() === "w" ? "0-1" : "1-0") : "1/2-1/2",
      );
      storeFinished(state, g, result);
    }
    set({ ...state, pgn: g.pgn(), started: true });
  }
  function play(m) {
    const moved = g.move(m);
    sound(moved.captured ? "capture" : "move");
    if (bot && !state.fen && moved.color === side && g.isCheckmate())
      progress({ ...stats, wins: stats.wins + 1 });
    commit();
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
    G(restore(source));
    V(null);
    H("");
    E(false);
    A(false);
    B(source.bot);
    L(source.skill);
    C(source.side);
  }
  function launch() {
    const fresh = start(computer, strength, computer ? color : "w");
    window.scrollTo({ top: 0, behavior: "smooth" });
    set({ ...fresh, started: true });
    G(new Chess());
    V(null);
    H("");
    E(false);
    A(false);
  }
  const picking = ask || !started;
  useEffect(() => {
    if (!thinking && hint !== "...") return;
    if (ask) return;
    const weakest = thinking && skill < 2;
    if (weakest && Math.random() < (skill === 0 ? 0.78 : 0.35)) {
      const options = g.moves({ verbose: true });
      const timer = setTimeout(
        () => play(options[Math.floor(Math.random() * options.length)]),
        440,
      );
      return () => clearTimeout(timer);
    }
    return search(
      g.fen(),
      thinking ? [0, 0, 3, 8, 14, 20][skill] : 18,
      thinking ? [180, 230, 360, 520, 800, 1200][skill] : 650,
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
  }, [g, state.pgn, thinking, hint, retry, ask]);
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
                : "You"
              : textSide(c)
        }
        rating={
          cpu
            ? "Level " +
              ((!started ? strength : skill) + 1) +
              " · " +
              levels[!started ? strength : skill]
            : (!started ? computer : bot)
              ? profile?.member
                ? "Signed in"
                : "Guest"
              : "Local player"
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
        <h2>New game</h2>
        <button className="icon" title="Appearance" onClick={paint}>
          <SlidersHorizontal />
        </button>
      </div>
      <div className="tabs">
        <button onClick={() => B(true)} className={computer ? "active" : ""}>
          <Bot />
          Computer
        </button>
        <button onClick={() => B(false)} className={!computer ? "active" : ""}>
          <UsersRound />
          Pass & play
        </button>
      </div>
      {computer ? (
        <>
          <section>
            <div className="split">
              <h4>Difficulty</h4>
              <b className="lime">{levels[strength]}</b>
            </div>
            <div className="steps">
              {levels.map((name, i) => (
                <button
                  key={i}
                  onClick={() => L(i)}
                  title={name}
                  aria-label={"Level " + (i + 1) + " " + name}
                  aria-pressed={i === strength}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h4>Play as</h4>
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
                  {c === "random" ? "Random" : textSide(c)}
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <p>
          Share this board with a friend. White moves first. Use Flip to rotate
          the board between turns.
        </p>
      )}
      <button className="primary" onClick={launch}>
        <Play fill="currentColor" />
        Start game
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
          {...settings}
          flip={flip}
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
              fresh.flip = flip;
              g.move(m);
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
              {!ask && (
                <button className="onlineAction" onClick={() => go("online")}>
                  <Globe2 />
                  Play online
                  <ArrowRight />
                </button>
              )}
              {ask && <button onClick={() => A(false)}>Back to game</button>}
            </>
          ) : (
            <>
              <div className="kicker">
                <Swords />
                {state.fen ? "What if?" : bot ? "vs Computer" : "Pass & play"}
              </div>
              <h2>
                {review !== null
                  ? "Game review"
                  : over ||
                    (thinking
                      ? "Thinking…"
                      : !bot
                        ? textSide(turn) + " to move"
                        : g.inCheck()
                          ? "You’re in check"
                          : "Your move")}
              </h2>
              {state.returnTo && (
                <button className="returnGame" onClick={resume}>
                  Return to original game
                </button>
              )}
              <History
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
                  A(true);
                  H("");
                }}
              >
                <RotateCcw />
                New game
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
            Daily challenge
          </span>
          <strong>Daily Five</strong>
          <span>
            {daily?.day === day() ? daily.list.length : 0} / 5 solved{" "}
            <ArrowRight />
          </span>
        </button>
      </div>
    </>
  );
}
function Account({ profile, stats, login, replay, locked, localReplay }) {
  const [games, S] = useState(null),
    [failure, Fail] = useState(false);
  useEffect(() => {
    if (profile)
      api("history")
        .then(S)
        .catch(() => Fail(true));
  }, [profile]);
  return (
    <>
      <p>
        {profile?.member
          ? "Progress syncs to your account."
          : "Play freely as a guest. Sign in to sync future puzzle totals, ladder progress and computer wins, and enter rated games."}
      </p>
      <div className="facts">
        {["Level", "Solved", "Bot wins"].map((v, i) => (
          <span key={v}>
            <b>{[stats.level, stats.solved, stats.wins][i]}</b>
            {v}
          </span>
        ))}
      </div>
      {profile?.member && (
        <p>
          Bullet {profile.ratings.bullet} · Blitz {profile.ratings.blitz} ·
          Rapid {profile.ratings.rapid}
        </p>
      )}
      {locked ? (
        <p>Finish the match or cancel matchmaking before changing accounts.</p>
      ) : profile?.member ? (
        <a
          className="exit"
          href="/signout-with-chatgpt?return_to=%2F"
          target="_top"
        >
          Sign out
        </a>
      ) : (
        <a className="primary exit" target="_top" href={login}>
          Sign in with ChatGPT
        </a>
      )}
      <h4>Finished on this device</h4>
      <Recents locked={locked} open={localReplay} />
      <h4>Online history</h4>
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
              ? "Draw"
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
const page = () =>
  ["daily", "ladder", "deep"].includes(location.hash.slice(1))
    ? "puzzles"
    : location.hash === "#online" || location.hash.startsWith("#invite=")
      ? "online"
      : "play";
function App() {
  const [tab, T] = useState(page),
    [settings, setSettings] = useState(() =>
      read("appearance", { skin: 2, style: 0, layout: 0 }),
    ),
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
  const [seen, Seen] = useState(() => new Set(read("seen-guest", []))),
    [syncing, Syncing] = useState(!guestBuild);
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
      guestBuild ? window.location.assign(liveSite + "#rankings") : M("rank"),
    login = signIn;
  function go(target, id = null) {
    if (locked) return;
    if (guestBuild && target === "online")
      return window.location.assign(liveSite + "#online");
    M("");
    Q(id);
    history.replaceState(null, "", "#" + target);
    T(page());
  }
  async function refresh(auto = false) {
    try {
      const p = await api("profile");
      const seenKey = "seen-" + (p.member ? p.alias : "guest");
      const consumed = new Set(read(seenKey, []));
      const outstanding = new Set(consumed);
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
      P(p);
      W("");
      const local = read("stats-" + (p.member ? p.alias : "guest"), empty);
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
      save("stats-" + (p.member ? p.alias : "guest"), merged);
      S(merged);
      if (auto && location.hash === "#rankings" && !p.active) {
        M("rank");
        history.replaceState(null, "", "#play");
      }
      if (auto && p.active) {
        R((v) => v + 1);
        go("online");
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
      M("");
      Q(null);
      R((v) => v + 1);
      T(page());
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [locked]);
  useEffect(() => {
    if (!guestBuild) refresh(true);
    else if (tab === "online")
      window.location.replace(liveSite + location.hash);
  }, []);
  function progress(value, puzzle) {
    if (puzzle) {
      const key = "seen-" + (profile?.member ? profile.alias : "guest");
      const next = new Set([...read(key, []), ...seen, puzzle]);
      save(key, [...next]);
      Seen(next);
    }
    S(value);
    save("stats-" + (profile?.member ? profile.alias : "guest"), value);
    if (profile?.member)
      api("save", { ...value, puzzle }).catch(() => W("Sync failed · Retry"));
  }
  function localReplay(next) {
    const current = read("game", start());
    const back = current.returnTo || current;
    save("game", { ...next, returnTo: back.started ? back : null });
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
          <div className="brand">
            <span>
              <Piece type="n" color="b" style={1} />
            </span>
            Playverse<b>Chess</b>
          </div>
          <nav>
            {[
              ["play", "Play", Swords],
              ["puzzles", "Puzzles", Jigsaw],
              ["online", "Online", Globe2],
            ].map(([id, v, Icon]) => (
              <button
                className={tab === id ? "on" : ""}
                key={id}
                onClick={() => go(id === "puzzles" ? "daily" : id)}
                disabled={locked && tab !== id}
              >
                <Icon />
                {v}
              </button>
            ))}
            <button onClick={rank}>
              <Trophy />
              Rankings
            </button>
          </nav>
          <div className="tools">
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
            <button className="icon" aria-label="Appearance" onClick={paint}>
              <Palette />
            </button>
            <button className="avatar" onClick={() => M("account")}>
              <UserRound />
              {profile?.member ? "Account" : "Guest"}
              <ChevronDown />
            </button>
          </div>
        </div>
      </header>
      {fallback && (
        <button className="warn" onClick={() => Fallback(false)}>
          3D requires WebGL 2. Playing in 2D · Dismiss
        </button>
      )}
      {warn && (
        <button className="warn" onClick={() => refresh(true)}>
          {warn}
        </button>
      )}
      <main>
        {tab === "online" ? (
          <Online
            key={select || "queue" + rev}
            {...common}
            {...{
              refresh,
              rank,
              login,
              select,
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
          <Local key={rev} initial={read("game", start())} {...common} />
        )}
      </main>
      <footer>
        Playverse Chess <span>·</span>{" "}
        <a
          href="https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f"
          target="_blank"
          rel="noreferrer"
        >
          Stockfish 17.1 source
        </a>{" "}
        <a href="/engine/COPYING.txt">GPL-3.0</a>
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
              modal === "rank" ? "World rankings" : profile?.alias || "Guest"
            }
            close={() => M("")}
          >
            {guestBuild ? (
              <>
                <p>Local progress on this device</p>
                <p>
                  Level {stats.level} · {stats.solved} solved · {stats.wins}{" "}
                  computer wins
                </p>
                <Recents open={localReplay} />
                <p>
                  Sign in on the Playverse game server for rated games and
                  synced practice. Your guest history stays here.
                </p>
                <a className="primary exit" href={signIn} target="_top">
                  Sign in with ChatGPT
                </a>
              </>
            ) : modal === "rank" ? (
              <Rankings profile={profile} />
            ) : (
              <Account
                {...{ profile, stats, login, locked }}
                localReplay={localReplay}
                replay={(id) => go("online", id)}
              />
            )}
          </Frame>
        )
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
