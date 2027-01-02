import {
  sqliteTable,
  text,
  integer,
  index,
  primaryKey,
} from "drizzle-orm/sqlite-core";
export const players = sqliteTable(
  "players",
  {
    id: text().primaryKey(),
    alias: text().notNull().unique(),
    member: integer().notNull(),
    progress: text().notNull().default("{}"),
    rapid: integer().notNull().default(1200),
    blitz: integer().notNull().default(1200),
    bullet: integer().notNull().default(1200),
    rapidGames: integer().notNull().default(0),
    blitzGames: integer().notNull().default(0),
    bulletGames: integer().notNull().default(0),
    queue: text(),
    inviteRef: text(),
    cacheKey: text(),
    username: text().unique(),
    ping: integer().notNull().default(0),
    queuedAt: integer(),
    active: text(),
  },
  (t) => [index("queue_active").on(t.queue, t.ping)],
);
export const matches = sqliteTable(
  "matches",
  {
    id: text().primaryKey(),
    white: text().notNull(),
    black: text().notNull(),
    mode: text().notNull(),
    rated: integer().notNull(),
    fen: text().notNull(),
    moves: text().notNull(),
    positions: text().notNull(),
    samples: text().notNull().default("[]"),
    chat: text().notNull().default("[]"),
    started: integer(),
    updated: integer().notNull(),
    wc: integer().notNull(),
    bc: integer().notNull(),
    version: integer().notNull(),
    result: text(),
    reason: text(),
    nonce: text(),
    delta: integer(),
    draw: text(),
    rematch: text(),
    rematchOf: text().unique(),
    host: text(),
    waitMs: integer(),
    country: text(),
  },
  (t) => [
    index("match_starts").on(t.started),
    index("match_updates").on(t.updated),
    index("white_history").on(t.white, t.updated),
    index("black_history").on(t.black, t.updated),
  ],
);
export const fairReview = sqliteTable(
  "fair_review",
  {
    id: text().primaryKey(),
    game: text().notNull(),
    subject: text().notNull(),
    mode: text().notNull(),
    created: integer().notNull(),
    trigger: text().notNull(),
    evidence: text().notNull(),
  },
  (t) => [index("review_by_player").on(t.subject, t.created)],
);
export const seenPuzzles = sqliteTable(
  "seen_puzzles",
  {
    id: text().primaryKey(),
    owner: text().notNull(),
    fingerprint: text().notNull(),
  },
  (t) => [index("seen_by_owner").on(t.owner)],
);

export const chatReports = sqliteTable("chat_reports", {
  id: text().primaryKey(),
  game: text().notNull(),
  subject: text().notNull(),
  reporter: text().notNull(),
  created: integer().notNull(),
  message: text().notNull(),
});

export const counters = sqliteTable(
  "counters",
  {
    day: text().notNull(),
    metric: text().notNull(),
    segment: text().notNull(),
    total: integer().notNull(),
    ms: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.metric, t.segment] })],
);
export const preferences = sqliteTable("preferences", {
  name: text().primaryKey(),
  enabled: integer().notNull(),
});

// Email is a private sign-in identifier only, never an authority for linking.
export const playerLogins = sqliteTable("player_logins", {
  lookup: text().primaryKey(),
  player: text().notNull().unique(),
  salt: text().notNull(),
  verifier: text().notNull(),
  recovery: text().notNull(),
  generation: integer().notNull(),
});
export const playerSessions = sqliteTable(
  "player_sessions",
  {
    digest: text().primaryKey(),
    player: text().notNull(),
    generation: integer().notNull(),
    expires: integer().notNull(),
  },
  (t) => [
    index("session_expiry").on(t.expires),
    index("session_player").on(t.player),
  ],
);
export const loginAttempts = sqliteTable(
  "login_attempts",
  {
    bucket: text().primaryKey(),
    count: integer().notNull(),
    expires: integer().notNull(),
  },
  (t) => [index("attempt_expiry").on(t.expires)],
);

export const friendships = sqliteTable(
  "friendships",
  {
    pair: text().primaryKey(),
    ref: text().notNull().unique(),
    sender: text().notNull(),
    recipient: text().notNull(),
    state: text().notNull(),
    updated: integer().notNull(),
  },
  (t) => [
    index("friends_in").on(t.recipient, t.state),
    index("friends_out").on(t.sender, t.state),
  ],
);

export const observations = sqliteTable("observations", {
  bucket:integer().notNull(), host:text().notNull(), metric:text().notNull(), segment:text().notNull(),
  total:integer().notNull(), ms:integer().notNull(),
}, t=>[primaryKey({columns:[t.bucket,t.host,t.metric,t.segment]})]);
