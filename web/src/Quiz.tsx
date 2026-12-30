import { useState } from "react";
import { type Props, rng, shuffle } from "./catalog";
const world =
  "India|New Delhi|🇮🇳,Japan|Tokyo|🇯🇵,France|Paris|🇫🇷,Brazil|Brasília|🇧🇷,Canada|Ottawa|🇨🇦,Kenya|Nairobi|🇰🇪,China|Beijing|🇨🇳,Australia|Canberra|🇦🇺,Mexico|Mexico City|🇲🇽,Germany|Berlin|🇩🇪,Italy|Rome|🇮🇹,Egypt|Cairo|🇪🇬,Thailand|Bangkok|🇹🇭,Argentina|Buenos Aires|🇦🇷,Portugal|Lisbon|🇵🇹,Spain|Madrid|🇪🇸"
    .split(",")
    .map((x) => x.split("|"));
const elements =
  "Gold Au,Iron Fe,Sodium Na,Chlorine Cl,Silver Ag,Carbon C,Nitrogen N,Potassium K,Lead Pb,Oxygen O,Calcium Ca,Hydrogen H,Copper Cu,Magnesium Mg,Mercury Hg,Helium He"
    .split(",")
    .map((x) => x.split(" "));
const planets = [
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
];
const words =
  "planet rocket island garden travel jungle marine ocean forest castle lantern comet rainbow desert crystal thunder".split(
    " ",
  );
export default function Quiz({ game: { id }, level, seed, finish }: Props) {
  const [i, I] = useState(0),
    [score, B] = useState(0),
    [choice, C] = useState(""),
    [hint, H] = useState(false);
  const r = rng(seed + i * 73183),
    pick = (n: number) => shuffle([...Array(n).keys()], rng(seed))[i];
  let q = "",
    ans = "",
    why = "",
    pool: string[] = [];
  function numeric(
    question: string,
    n: number,
    explanation: string,
    f = (x: number) => String(x),
  ) {
    q = question;
    ans = f(n);
    why = explanation;
    pool = [-1, 1, 2, 3, 5, 6, 10, 12, 20].map((x) => f(x + n));
  }
  const a = r(12 + level * 60) + 2,
    b = r(7 + level * 9) + 2;
  switch (id) {
    case "math":
      if (i % 2)
        numeric(
          a + " × " + b,
          a * b,
          "Add " + a + " to itself " + b + " times.",
        );
      else
        numeric(a + " + " + b + " × 2", a + b * 2, "Multiply before adding.");
      break;
    case "sequence": {
      const f = (j: number) => a + b * j + level * j * j;
      numeric(
        [0, 1, 2, 3].map(f).join("   ·   ") + "   ·   ?",
        f(4),
        level
          ? "The gaps grow by " + level * 2 + " each time."
          : "Add " + b + " each time.",
      );
      break;
    }
    case "clock": {
      const f = (m: number) =>
        String(Math.floor(m / 60) % 24).padStart(2, "0") +
        ":" +
        String(m % 60).padStart(2, "0");
      let start = r(1440),
        d = a * 3 + b;
      numeric(
        f(start) + " + " + d + " minutes",
        start + d,
        "Every 60 minutes adds an hour.",
        f,
      );
      break;
    }
    case "binary":
      numeric(a.toString(2) + "₂", a, "Add the place values of all the ones.");
      break;
    case "riddles": {
      const kind = pick(5);
      if (kind === 0)
        numeric(
          "I double a secret number and add " +
            b +
            ". I get " +
            (a * 2 + b) +
            ". What was my number?",
          a,
          "Undo the addition first, then halve.",
        );
      if (kind === 1)
        numeric(
          "There are " +
            (a + b) +
            " bicycles and tricycles with " +
            (a * 2 + b * 3) +
            " wheels. How many tricycles?",
          b,
          "Each tricycle has one extra wheel.",
        );
      if (kind === 2)
        numeric(
          "A snail climbs " +
            (b + 1) +
            " m by day and slips " +
            b +
            " m at night. Days to escape a " +
            (a + b) +
            " m well?",
          a,
          "The snail does not slip after reaching the top.",
        );
      if (kind === 3)
        numeric(
          "I finish ahead of " +
            b +
            " runners and behind " +
            a +
            ". How many ran, including me?",
          a + b + 1,
          "Count the runner in the middle too.",
        );
      if (kind === 4)
        numeric(
          "A clock chimes " +
            (b + 1) +
            " times in " +
            b * 2 +
            " seconds. How long for " +
            (a + 1) +
            " chimes?",
          a * 2,
          "Count the gaps between chimes.",
        );
      break;
    }
    case "words": {
      ans = words[pick(words.length)];
      let letters = shuffle([...ans], r).join("");
      if (letters === ans) letters = ans.slice(1) + ans[0];
      q = letters.toUpperCase().split("").join(" ");
      pool = words;
      why = "Starts with " + ans[0].toUpperCase();
      break;
    }
    case "planets": {
      const k = pick(8);
      q = "Which planet is number " + (k + 1) + " from the Sun?";
      ans = planets[k];
      pool = planets;
      why = k
        ? "It follows " + planets[k - 1] + "."
        : "It is closest to the Sun.";
      break;
    }
    default: {
      const list = id === "chem" ? elements : world,
        v = list[pick(list.length)],
        key = id === "atlas" ? 0 : 1;
      q =
        id === "atlas"
          ? v[2]
          : (id === "chem" ? "Symbol for " : "Capital of ") + v[0] + "?";
      ans = v[key];
      pool = list.map((x) => x[key]);
      why = id === "atlas" ? "Capital · " + v[1] : "Starts with " + ans[0];
    }
  }
  const options = shuffle(
    [
      ans,
      ...shuffle(
        pool.filter((x) => x !== ans),
        r,
      ).slice(0, 3),
    ],
    r,
  );
  return (
    <div className="quiz">
      <div className="row">
        Question {i + 1} / 5 <progress value={i + 1} max={5} />
        {score} pts
      </div>
      <h2 className={id === "atlas" ? "flag" : ""}>{q}</h2>
      <div className="options">
        {options.map((x) => (
          <button
            key={x}
            className={
              !choice ? "" : x === ans ? "correct" : x === choice ? "wrong" : ""
            }
            disabled={!!choice}
            onClick={() => {
              C(x);
              if (x === ans) B(score + (hint ? 5 : 10) * (1 + level));
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {choice || hint ? (
        <p>{why}</p>
      ) : (
        <button onClick={() => H(true)}>Hint · half points</button>
      )}
      {choice && (
        <button
          className="white"
          onClick={() => {
            if (i === 4) finish(score);
            else {
              I(i + 1);
              C("");
              H(false);
            }
          }}
        >
          {i === 4 ? "See score" : "Next question →"}
        </button>
      )}
    </div>
  );
}
