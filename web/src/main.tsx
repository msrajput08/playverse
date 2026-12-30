import { guestOnly } from "./environment";
import {
  useState as state,
  useEffect,
  lazy,
  Suspense,
  type FormEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Gamepad2,
  House,
  Heart,
  Search,
  UserRound,
  Globe,
  Play,
  Dices,
  Users,
  LayoutGrid,
  Brain,
  Atom,
  Joystick,
  ChessKnight,
  Sun,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  Star,
  Trophy,
  Flame,
  CalendarDays,
  Layers,
  PartyPopper,
  Store,
  Compass,
  Expand,
} from "lucide-react";
import { get, set } from "idb-keyval";
import "@fontsource-variable/outfit";
import "@fontsource-variable/nunito";
import "@fontsource/noto-color-emoji";
import "./style.css";
import { games, groups, type Game } from "./catalog";
import { Art, Rocket } from "./Art";
const Solar = lazy(() => import("./Solar")),
  Blocks = lazy(() => import("./Blocks")),
  Break = lazy(() => import("./Break")),
  Studio = lazy(() => import("./Studio")),
  Duel = lazy(() => import("./Duel")),
  Arcade = lazy(() => import("./Arcade")),
  Quiz = lazy(() => import("./Quiz")),
  Puzzle = lazy(() => import("./Puzzle")),
  Lab = lazy(() => import("./Lab"));
const icons = [
  LayoutGrid,
  Users,
  ChessKnight,
  Joystick,
  Brain,
  Atom,
  Sun,
  Compass,
  Layers,
  PartyPopper,
  Store,
];
const translations = [
  [
    "Home",
    "Favorites",
    "Daily challenge",
    "Search games",
    "Sign in",
    "Play now",
    "Surprise me",
    "Featured game",
    "Popular games",
    "All games",
    "Multiplayer",
    "Board",
    "Arcade",
    "Brain",
    "Science",
    "Relaxing",
    "Trivia",
    "Cards",
    "Party",
    "Simulation",
  ],
  [
    "होम",
    "पसंदीदा",
    "आज की चुनौती",
    "खेल खोजें",
    "लॉग इन",
    "अभी खेलें",
    "कोई भी खेल",
    "खास खेल",
    "लोकप्रिय खेल",
    "सभी खेल",
    "मल्टीप्लेयर",
    "बोर्ड",
    "आर्केड",
    "दिमागी",
    "विज्ञान",
    "आराम",
    "प्रश्नोत्तरी",
    "कार्ड",
    "पार्टी",
    "सिमुलेशन",
  ],
  [
    "मुख्यपृष्ठ",
    "आवडते",
    "आजचे आव्हान",
    "खेळ शोधा",
    "लॉग इन",
    "आता खेळा",
    "कोणताही खेळ",
    "खास खेळ",
    "लोकप्रिय खेळ",
    "सर्व खेळ",
    "एकत्र खेळा",
    "बोर्ड",
    "आर्केड",
    "बुद्धी",
    "विज्ञान",
    "निवांत",
    "प्रश्नमंजुषा",
    "पत्ते",
    "पार्टी",
    "सिम्युलेशन",
  ],
];
type Stats = {
  liked: string[];
  best: Record<string, number>;
  rounds: number;
  recent: string[];
  daily: string;
};
const empty: Stats = { liked: [], best: {}, rounds: 0, recent: [], daily: "" };
const day = new Date().toISOString().slice(0, 10),
  today = Number(day.replaceAll("-", ""));
const daily = games.filter((g) => g.engine === "quiz")[
  today % games.filter((g) => g.engine === "quiz").length
];
let token = "";
async function api(path: string, body?: object) {
  const res = await fetch("/api/" + path, {
    method: path === "me" && body ? "DELETE" : body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok)
    throw Error(
      (
        {
          409: "Name taken. Choose another.",
          401: "Check your name and password.",
          403: "Reload to refresh your session.",
          400: "Use a valid name and a password of 10–72 bytes.",
        } as Record<number, string>
      )[res.status] || "Account service unavailable.",
    );
  if (!body) {
    let user = await res.json();
    token = user.token;
    return user;
  }
}
function App() {
  const [route, nav] = state(location.hash),
    [lang, L] = state(Number(localStorage.pvLang) || 0),
    [q, Q] = state(""),
    [filter, F] = state(0),
    [fav, Fav] = state(false),
    [modal, M] = state(false),
    [reg, R] = state(false),
    [name, N] = state(""),
    [error, E] = state(""),
    [stats, S] = state(empty),
    [ready, load] = state(false),
    [big, B] = state(localStorage.pvLarge === "true"),
    [slide, H] = state(0),
    [expanded, A] = state(false),
    [profile, U] = state(false);
  const badges: [string, boolean][] = [
    ["First finish", stats.rounds > 0],
    ["Explorer", Object.keys(stats.best).length >= 5],
    ["Regular", stats.rounds >= 20],
    ["Daily star", !!stats.daily],
    ["Collector", stats.liked.length >= 5],
    [
      "Scientist",
      games.filter((x) => x.group === "Science" && stats.best[x.id] > 0)
        .length >= 3,
    ],
  ];
  useEffect(() => {
    document.documentElement.lang = ["en", "hi", "mr"][lang] || "en";
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        M(false);
        U(false);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [lang]);
  const t = translations[lang] || translations[0],
    g = games.find((g) => g.id === route.slice(1).split("/")[0]);
  async function refresh() {
    let user = guestOnly ? null : await api("me").catch(() => null);
    N(user?.name || "");
    S({
      ...empty,
      ...(user?.name ? user.data : await get("guest").catch(() => null)),
    });
    load(true);
  }
  useEffect(() => {
    refresh();
    window.onhashchange = () => {
      nav(location.hash);
      window.scrollTo(0, 0);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (name) {
      const timer = setTimeout(
        () =>
          api("progress", { name, ...stats }).catch(() =>
            E("Progress sync failed. Please sign in again."),
          ),
        200,
      );
      return () => clearTimeout(timer);
    }
    set("guest", stats).catch(() => E("Device storage unavailable."));
  }, [stats, name, ready]);
  function home(f = false) {
    location.hash = "";
    Fav(f);
    Q("");
    F(0);
    window.scrollTo(0, 0);
  }
  function like(id: string) {
    S((s) => ({
      ...s,
      liked: s.liked.includes(id)
        ? s.liked.filter((x) => x !== id)
        : [...s.liked, id],
    }));
  }
  async function sign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      if (!token) await api("me");
      await api("login", {
        ...Object.fromEntries(new FormData(form)),
        register: reg,
      });
      await refresh();
      M(false);
      E("");
    } catch (err) {
      E(String(err));
    }
  }
  const featured = ["orbit", "chess", "chroma"].map((id) =>
    games.find((g) => g.id === id)!,
  )[slide];
  const list = games.filter(
    (x) =>
      (!fav || stats.liked.includes(x.id)) &&
      (!filter ||
        (filter === 1
          ? x.engine === "duel" || ["spy", "mime", "dots"].includes(x.id)
          : x.group === groups[filter])) &&
      [x.title, x.group, x.help]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const browse = !fav && !filter && !q;
  return (
    <div className={big ? "large" : ""}>
      <header>
        <nav>
          <button className="logo" onClick={() => home()}>
            <span>
              <Gamepad2 size={29} strokeWidth={2.6} />
            </span>
            Play<b>verse</b>
          </button>
          <button
            className={"link " + (!fav && !g ? "on" : "")}
            onClick={() => home()}
          >
            <House />
            {t[0]}
          </button>
          <button
            className={"link " + (fav ? "on" : "")}
            onClick={() => home(true)}
          >
            <Heart />
            {t[1]}
          </button>
          <a className="link" href={"#" + daily.id + "/daily"}>
            <CalendarDays />
            {t[2]}
            {stats.daily === day ? " ✓" : ""}
          </a>
          <label className="search">
            <Search />
            <input
              placeholder={t[3]}
              value={q}
              onChange={(e) => {
                if (g) home();
                F(0);
                Q(e.target.value);
              }}
            />
            {q && (
              <button aria-label="Clear" onClick={() => Q("")}>
                <X />
              </button>
            )}
          </label>
          <label className="locale">
            <Globe />
            {["EN", "हि", "म"][lang]}
            <select
              value={lang}
              aria-label="Language"
              onChange={(e) => L(+(localStorage.pvLang = e.target.value))}
            >
              <option value="0">English</option>
              <option value="1">हिन्दी</option>
              <option value="2">मराठी</option>
            </select>
          </label>
          <button
            className="primary account"
            onClick={() => {
              if (guestOnly) return U(true);
              M(true);
              R(false);
              E("");
            }}
          >
            <UserRound />
            {guestOnly ? "Guest" : name || t[4]}
          </button>
        </nav>
      </header>
      {error && !modal && <p role="alert">{error}</p>}
      <main>
        {g ? (
          ready && (
            <Player
              key={route}
              {...{ g, stats, like }}
              dailyMode={route === "#" + daily.id + "/daily"}
              record={(score) =>
                S((s) => ({
                  ...s,
                  rounds: s.rounds + 1,
                  best: {
                    ...s.best,
                    [g.id]: Math.max(score, s.best[g.id] || 0),
                  },
                  recent: [g.id, ...s.recent.filter((i) => i !== g.id)].slice(
                    0,
                    6,
                  ),
                  daily:
                    route.endsWith("/daily") && g === daily ? day : s.daily,
                }))
              }
            />
          )
        ) : (
          <>
            {browse && (
              <section className={"hero slide" + slide}>
                <div className="scene">
                  {slide === 0 ? <Rocket /> : <Art game={featured} />}
                </div>
                <div className="intro">
                  <small>
                    <Star fill="#ffdb51" color="#ffdb51" />
                    {t[7]}
                  </small>
                  <h1>{featured.title}</h1>
                  <p>
                    {
                      [
                        "Dodge meteors, collect stars, and rule the galaxy.",
                        "Plan your next move. Challenge a friend or the computer.",
                        "Match the colors, chain your plays, and clear your hand.",
                      ][slide]
                    }
                  </p>
                  <div className="row">
                    <a className="white" href={"#" + featured.id}>
                      <Play fill="currentColor" />
                      {t[5]}
                    </a>
                    <button
                      className="glass"
                      onClick={() =>
                        (location.hash =
                          games[Math.floor(Math.random() * games.length)].id)
                      }
                    >
                      <Dices />
                      {t[6]}
                    </button>
                  </div>
                </div>
                <div className="dots">
                  {[0, 1, 2].map((i) => (
                    <button
                      aria-label={"Slide " + (i + 1)}
                      key={i}
                      className={slide === i ? "active" : ""}
                      onClick={() => H(i)}
                    />
                  ))}
                </div>
                <div className="arrows">
                  {[ChevronLeft, ChevronRight].map((I, i) => (
                    <button
                      aria-label={i ? "Next" : "Previous"}
                      key={i}
                      onClick={() => H((slide + (i ? 1 : 2)) % 3)}
                    >
                      <I />
                    </button>
                  ))}
                </div>
              </section>
            )}
            <section className="filters">
              {icons.map((I, i) => (
                <button
                  key={i}
                  className={i === filter ? "primary" : ""}
                  onClick={() => {
                    F(i);
                    A(true);
                  }}
                >
                  <I />
                  {t[i + 9]}
                </button>
              ))}
            </section>
            <div className="heading">
              <h2>
                {fav ? <Heart /> : <Flame fill="#ff7955" color="#ff5b38" />}
                {fav
                  ? t[1]
                  : q
                    ? "Search results"
                    : browse && !expanded
                      ? t[8]
                      : t[9 + filter]}
              </h2>
              {browse && !expanded ? (
                <button onClick={() => A(true)}>
                  View all <ChevronRight />
                </button>
              ) : (
                <b>{list.length} games</b>
              )}
            </div>
            <div className="cards">
              {list
                .slice(0, browse && !expanded ? 10 : undefined)
                .map((game) => (
                  <article key={game.id}>
                    <a href={"#" + game.id}>
                      <Art game={game} />
                      <div className="meta">
                        <h3>{game.title}</h3>
                        <span>
                          {game.group}
                          {game.engine === "duel" ? " · 2 players" : ""}
                        </span>
                      </div>
                    </a>
                    <button
                      aria-label={"Favorite " + game.title}
                      className="like"
                      onClick={() => like(game.id)}
                    >
                      <Heart
                        {...(stats.liked.includes(game.id)
                          ? { color: "#fa4974", fill: "#fa4974" }
                          : {})}
                      />
                    </button>
                  </article>
                ))}
            </div>
            {!list.length && (
              <div className="panel">
                <h2>
                  {fav ? "Tap a heart to save a game." : "No games found"}
                </h2>
                <button className="primary" onClick={() => home()}>
                  Browse games
                </button>
              </div>
            )}
            {browse && !expanded && (
              <button className="more" onClick={() => A(true)}>
                Explore all {games.length} games <ChevronRight />
              </button>
            )}
          </>
        )}
      </main>
      <footer>
        <button onClick={() => U(true)}>
          <Trophy /> My achievements ({badges.filter((x) => x[1]).length}/6)
        </button>{" "}
        <button
          onClick={() => {
            localStorage.pvLarge = String(!big);
            B(!big);
          }}
        >
          Aa {big ? "Standard" : "Large"} text
        </button>
      </footer>
      {profile && (
        <div className="overlay" onClick={() => U(false)}>
          <section
            className="panel trophies"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Close"
              onClick={() => U(false)}
            >
              <X />
            </button>
            <h2>{name || "Guest"} · Progress</h2>
            <p>
              {stats.rounds} rounds played · {Object.keys(stats.best).length}{" "}
              games scored
            </p>
            <div className="options">
              {badges.map(([title, on], i) => (
                <div key={title} className={on ? "earned" : ""}>
                  <Trophy />
                  {title}
                  <small>
                    {
                      [
                        "Finish a round",
                        "Score in 5 games",
                        "Finish 20 rounds",
                        "Finish a daily",
                        "Save 5 favorites",
                        "Score in 3 science games",
                      ][i]
                    }
                  </small>
                </div>
              ))}
            </div>
            <p>Personal bests</p>
            {games
              .filter((x) => x.id in stats.best)
              .map((x) => (
                <a key={x.id} href={"#" + x.id} onClick={() => U(false)}>
                  {x.title} <b>{stats.best[x.id]}</b>
                </a>
              ))}
          </section>
        </div>
      )}
      {modal && (
        <div className="overlay" onClick={() => M(false)}>
          <section
            className="panel"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Close"
              onClick={() => M(false)}
            >
              <X />
            </button>
            <h2>{name || (reg ? "Create account" : "Welcome back")}</h2>
            {name ? (
              <>
                <p>
                  {stats.rounds} rounds · {stats.liked.length} favorites
                </p>
                <button
                  className="primary"
                  onClick={async () => {
                    await api("logout", {});
                    await refresh();
                    M(false);
                  }}
                >
                  Sign out
                </button>
                <button
                  onClick={async () => {
                    if (
                      confirm(
                        "Delete this account and its saved progress permanently?",
                      )
                    ) {
                      await api("me", {});
                      await refresh();
                      M(false);
                    }
                  }}
                >
                  Delete account
                </button>
              </>
            ) : (
              <>
                <p>
                  Sync scores and favorites. Guest saves stay separate on this
                  device.
                </p>
                <form onSubmit={sign}>
                  <input
                    required
                    name="name"
                    pattern="[A-Za-z0-9_]{3,24}"
                    title="3–24 letters, digits or underscores"
                    placeholder="Nickname · no real names"
                    autoComplete="username"
                  />
                  <input
                    name="password"
                    required
                    type="password"
                    minLength={10}
                    placeholder="Password · at least 10 characters"
                    autoComplete={reg ? "new-password" : "current-password"}
                  />
                  <button className="primary">
                    {reg ? "Create account" : "Sign in"}
                  </button>
                </form>
                <button
                  onClick={() => {
                    R(!reg);
                    E("");
                  }}
                >
                  {reg
                    ? "Already registered? Sign in"
                    : "New here? Create account"}
                </button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        </div>
      )}
    </div>
  );
}
function Player({
  g,
  like,
  stats,
  record,
  dailyMode,
}: {
  g: Game;
  like: (id: string) => void;
  stats: Stats;
  record: (n: number) => void;
  dailyMode: boolean;
}) {
  const [round, restart] = state(0),
    [level, L] = state(0),
    [end, done] = state(""),
    [seed] = state(dailyMode ? today : Date.now()),
    [wide, W] = state(false);
  const engines: Record<string, typeof Duel> = {
    duel: Duel,
    arcade: Arcade,
    puzzle: Puzzle,
    quiz: Quiz,
    lab: Lab,
    store: Lab,
    studio: Studio,
    solar: Solar,
    blocks: Blocks,
    bricks: Break,
  };
  const Engine = engines[g.engine];
  function reset() {
    restart((i) => i + 1);
    done("");
  }
  return (
    <div className={"player " + (wide ? "wide" : "")}>
      <div className="toolbar">
        <a href="#" aria-label="Back to games">
          <ChevronLeft /> Games
        </a>
        <button aria-label="Favorite" onClick={() => like(g.id)}>
          <Heart fill={stats.liked.includes(g.id) ? "#fa4974" : "none"} />
        </button>
        <button aria-label="Focus mode" onClick={() => W(!wide)}>
          <Expand />
        </button>
        <button onClick={reset}>
          <RotateCcw />
          Restart
        </button>
      </div>
      <section className={"stage theme" + g.color}>
        <div className="gtitle">
          <Art game={g} />
          <h1>
            {dailyMode ? "Daily · " : ""}
            {g.title}
          </h1>
        </div>
        <p>{g.help}</p>
        {!dailyMode && ["quiz", "arcade"].includes(g.engine) && (
          <div className="levels">
            {["Easy", "Medium", "Hard"].map((n, i) => (
              <button
                key={n}
                className={i === level ? "active" : ""}
                onClick={() => {
                  L(i);
                  reset();
                }}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        {end ? (
          <div className="result">
            <Trophy size={52} />
            <h2>{end}</h2>
            <button className="white" onClick={reset}>
              Play again
            </button>
          </div>
        ) : (
          <Suspense fallback={<p>Loading…</p>}>
            <Engine
              key={round}
              game={g}
              level={level}
              seed={seed + (dailyMode ? 0 : round * 23871)}
              finish={(n, caption) => {
                done(caption || "Score · " + n);
                record(n);
              }}
            />
          </Suspense>
        )}
      </section>
      <div className="toolbar">
        <b>Best score · {stats.best[g.id] || 0}</b>
        <span>{stats.rounds} rounds played</span>
      </div>
      {stats.recent.length > 0 && (
        <div className="row">
          Recently played{" "}
          {stats.recent.map((i) => (
            <a key={i} href={"#" + i}>
              {games.find((x) => x.id === i)?.title}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
