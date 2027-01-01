import { useState, useEffect, useRef } from "react";
import {
  Check,
  CheckCheck,
  Flag,
  Handshake,
  ListOrdered,
  X,
} from "lucide-react";
import { t } from "./locale";
import { Frame } from "./ui";

export function useCompactMatch() {
  const [query] = useState(() =>
    window.matchMedia(
      "(max-width: 860px), (max-height: 540px) and (max-width: 1024px)",
    ),
  );
  const [compact, set] = useState(query.matches);
  useEffect(() => {
    const change = () => set(query.matches);
    change();
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, [query]);
  return compact;
}

// Keep mobile sheets inside the visible viewport when a keyboard opens.
export function MatchSheet({ title, close, children }) {
  const host = useRef(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    function resize() {
      const style = host.current.style;
      style.setProperty("--sheet-h", view.height + "px");
      style.setProperty("--sheet-y", view.offsetTop + "px");
    }
    resize();
    view.addEventListener("resize", resize);
    view.addEventListener("scroll", resize);
    return () => {
      view.removeEventListener("resize", resize);
      view.removeEventListener("scroll", resize);
    };
  }, []);
  return (
    <div className="matchSheet" ref={host}>
      <Frame title={title} close={close}>
        {children}
      </Frame>
    </div>
  );
}

export function DrawCard({ disabled, close, answer }) {
  useEffect(() => {
    function escape(e) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [close]);
  return (
    <section
      className="finish drawCard"
      role="region"
      aria-labelledby="draw-title"
    >
      <button className="dismiss" aria-label={t("View board")} onClick={close}>
        <X />
      </button>
      <div className="laurel" aria-hidden="true">
        <i />
        <Handshake />
        <i />
      </div>
      <strong id="draw-title" role="alert">
        {t("Draw offer")}
      </strong>
      <span>{t("Your opponent offers a draw.")}</span>
      <div className="drawChoices">
        <button disabled={disabled} onClick={() => answer("decline")}>
          {t("Decline")}
        </button>
        <button
          disabled={disabled}
          className="primary"
          onClick={() => answer("accept")}
        >
          <Check />
          {t("Accept draw")}
        </button>
      </div>
    </section>
  );
}

export function MatchActions({
  game,
  moves,
  compact,
  disabled,
  sheet,
  setSheet,
  send,
  resign,
  reopen,
}) {
  const log = useRef(null);
  const offered = game.draw === game.color;
  const incoming = game.draw && !offered;
  const label = offered
    ? "Draw offered"
    : incoming
      ? "Draw offer"
      : game.declined
        ? "Draw declined"
        : "Offer draw";
  const Icon = offered ? CheckCheck : Handshake;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [moves.length, sheet, compact]);
  const history = (
    <div className="moves" ref={log} dir="ltr" aria-label={t("Moves")}>
      {moves.length === 0 && <p dir="auto">{t("No moves yet")}</p>}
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
  );
  return (
    <>
      {compact ? (
        <>
          <button
            className="openMoves"
            aria-haspopup="dialog"
            onClick={() => setSheet("moves")}
          >
            <ListOrdered />
            <span>{t("Moves")}</span>
          </button>
          {sheet === "moves" && (
            <MatchSheet title={t("Moves")} close={() => setSheet(null)}>
              {history}
              <p>{t("Clocks run while you are away.")}</p>
            </MatchSheet>
          )}
        </>
      ) : (
        <>
          {history}
          <p>{t("Clocks run while you are away.")}</p>
        </>
      )}
      <button
        className={
          "drawAction" + (incoming ? " incoming" : offered ? " offered" : "")
        }
        aria-label={t(label)}
        title={t(label)}
        disabled={disabled || offered || !!game.declined}
        onClick={() => (incoming ? reopen() : send("offer"))}
      >
        <Icon />
        <span>{t(compact ? "Draw" : label)}</span>
      </button>
      <button className="resignAction" disabled={disabled} onClick={resign}>
        <Flag />
        <span>{t("Resign")}</span>
      </button>
    </>
  );
}
