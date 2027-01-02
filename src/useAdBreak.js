import { useEffect } from "react";

// Only expose presentation state. No moves, player IDs or ad requests.
export function useAdBreak(finished) {
  useEffect(() => {
    const host = document.getElementById("game-sponsor");
    if (!host || !finished) return;
    host.setAttribute("data-result", "");
    return () => host.removeAttribute("data-result");
  }, [finished]);
}
