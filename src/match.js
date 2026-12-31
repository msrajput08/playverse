// A displayed clock is only a projection. Only the server decides a flag.
export function clockDisplay(ms, running) {
  const remaining = Math.max(0, ms);
  const urgent = running && remaining < 10000;
  if (urgent) {
    const ticks = Math.ceil(remaining / 100);
    return { urgent, text: (ticks / 10).toFixed(1) };
  }
  const seconds = Math.ceil(remaining / 1000);
  return {
    urgent,
    text:
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"),
  };
}

// Match the exact ply, not the last move. The other player may already have
// replied before the connection returns, or a second tab may have moved.
export function moveConfirmed(receipt, snapshot) {
  return (
    receipt.id === snapshot.id && snapshot.moves[receipt.ply] === receipt.lan
  );
}
