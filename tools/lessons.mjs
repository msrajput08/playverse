import { Chess } from "chess.js";

// Build from the position itself so the accessible description and diagram agree.
const pieces = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
};
function diagram(chess, focus) {
  const labels = [],
    squares = [];
  chess
    .board()
    .flat()
    .forEach((piece, i) => {
      const row = Math.floor(i / 8),
        col = i % 8;
      const square = "abcdefgh"[col] + (8 - row);
      if (piece)
        labels.push(
          `${piece.color === "w" ? "White" : "Black"} ${pieces[piece.type]} on ${square}`,
        );
      const tone = (row + col) % 2 ? "dark" : "light";
      const glyph = piece
        ? "♚♛♜♝♞♟"["kqrbnp".indexOf(piece.type)] + "\ufe0e"
        : "";
      squares.push(
        `<span class="${tone} ${piece?.color || ""} ${focus.includes(square) ? "mark" : ""}">${glyph}${!col ? "<i>" + (8 - row) + "</i>" : ""}${row === 7 ? "<b>" + square[0] + "</b>" : ""}</span>`,
      );
    });
  return `<figure><div class="board" role="img" aria-label="${labels.join(", ")}">${squares.join("")}</div><figcaption>${chess.turn() === "w" ? "White" : "Black"} to move · White plays up the board</figcaption></figure>`;
}

export const lessons = [
  {
    slug: "defend-f7",
    title: "Defend f7 before chasing the queen",
    description:
      "Spot a two-piece attack in the opening and choose a move that develops a knight while saving your king.",
    moves: ["e4", "e5", "Bc4", "Nc6", "Qh5"],
    focus: ["c4", "h5", "f7"],
    intro: `<p>Try <strong>1. e4 e5 2. Bc4 Nc6 3. Qh5</strong> in a <a href="/two-player-chess/">two-player game</a>. The white queen has come out early. Before you move another pawn, follow the two diagonals that meet on f7.</p>`,
    question: "Can Black afford to play 3…h6?",
    hint: "Imagine the queen on f7. Which white piece would stop the black king from capturing it?",
    answer: `<p><strong>3…h6? 4. Qxf7#</strong> ends the game. The bishop on c4 protects f7 through d5 and e6. The queen checks from the adjacent diagonal, so Black cannot block. The queen also controls e7 and f8, and Black’s own pieces occupy d7 and d8.</p>
    <p>Instead try <strong>3…g6</strong>. The pawn blocks the queen’s path through g6 and attacks her. After <strong>4. Qf3</strong>, the threat returns down the f-file. Now <strong>4…Nf6</strong> puts a knight between the queen and f7. Black has developed a piece and defended the threat at once.</p>`,
    lines: [
      ["h6", "Qxf7#"],
      ["g6", "Qf3", "Nf6"],
    ],
    drill:
      "Undo until you reach the position after Qh5. Trace the queen’s line to e5 as well as f7. What would happen if the black knight on c6 were still on b8? The e5 pawn would lose its defender, making Qxe5+ possible after …g6.",
    action: ["/two-player-chess/", "Replay both lines"],
  },
  {
    slug: "back-rank",
    title: "Find a back-rank mate",
    description:
      "Use a rook and three enemy pawns to practise checking escape squares, blocks and captures.",
    fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
    focus: ["f7", "g7", "h7"],
    intro: `<p>White has a clear e-file and an exposed back rank to aim at. Black’s pawns look like a shelter, but they also occupy three squares the king might need. Find a move that gives check and covers both remaining exits.</p>`,
    question: "Which square lets the rook cover f8 and h8 in one move?",
    hint: "Trace the e-file all the way up. After the rook arrives, imagine removing the black king from g8 to see where the rook’s line continues.",
    answer: `<p><strong>1. Re8#</strong> is mate. The rook attacks g8 through f8. A king move to f8 would move straight into the rook’s attack. A move to h8 would uncover the rest of the same line. The pawns occupy f7, g7 and h7.</p>
    <p>The other two tests also fail for Black. The king is two files away from the rook, so it cannot capture it. To block, a defender would have to land on f8. None of the pawns can move backwards.</p>`,
    lines: [["Re8#"]],
    drill:
      "Move the black h-pawn to h6 in your imagination. After Re8+, the king could step to h7. In your own games, check whether that escape square is safe before spending a turn to create it. A bishop on d3, for example, could cover h7.",
    action: ["/mate-in-one/", "Practise mate in one"],
  },
  {
    slug: "knight-fork",
    title: "Win the queen with a knight fork",
    description:
      "Work backwards from the king and queen to find a checking fork, then test whether the knight can finish the job.",
    fen: "6k1/8/8/3q4/4N3/8/8/6K1 w - - 0 1",
    focus: ["g8", "d5"],
    intro: `<p>It is tempting to retreat the knight because the queen attacks e4. Start with a different question. From which squares could a knight attack the king on g8? Make a list before you look at White’s legal moves.</p>`,
    question: "Can White give check and attack d5 with the same knight move?",
    hint: "A knight could check from e7, f6 or h6. Only one of these squares is a knight move from e4.",
    answer: `<p>Play <strong>1. Nf6+</strong>. From f6 the knight attacks g8 and d5. A knight check cannot be blocked. The queen cannot take the knight because the move from d5 to f6 is neither straight nor diagonal. The king has to move.</p>
    <p>After <strong>1…Kf7 2. Nxd5</strong>, White has taken the queen. Now count what remains. A king and one knight cannot checkmate a bare king, so the fork <strong>saves a draw</strong>. Winning material and winning the game are different questions.</p>`,
    lines: [["Nf6+", "Kf7", "Nxd5"]],
    drill:
      "Add a white pawn on a2 in your imagination. The fork still works, but now White can play for promotion. When reviewing a capture, pause one move later and describe the ending you have actually reached.",
    action: ["/chess-vs-computer/", "Play a practice game"],
  },
];

export function exercise(lesson) {
  const board = new Chess(lesson.fen);
  for (const move of lesson.moves || []) board.move(move, { strict: true });
  for (const line of lesson.lines) {
    const variation = new Chess(board.fen());
    for (const move of line) {
      if (variation.move(move, { strict: true }).san !== move)
        throw Error("Check lesson move " + move);
    }
  }
  return `${lesson.intro}<div class="study">${diagram(board, lesson.focus)}
    <div><h2>${lesson.question}</h2><details><summary>Show a hint</summary><p>${lesson.hint}</p></details></div></div>
    <details class="solution"><summary>Reveal the solution</summary>${lesson.answer}</details>
    <h2>Change one thing</h2><p>${lesson.drill}</p>
    <a class="play" href="${lesson.action[0]}">${lesson.action[1]} →</a>`;
}
