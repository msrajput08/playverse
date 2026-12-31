export const replies = ["Good luck!", "Nice move!", "Good game!"];

// The chat endpoint and the match poll return separate rolling snapshots.
// Use the server's append order even if an earlier request finishes last.
export function newestChat(current = [], incoming = []) {
  const last = current.at(-1);
  if (!last) return incoming;
  if (!incoming.length || incoming.at(-1).id === last.id) return current;
  if (incoming.some((m) => m.id === last.id)) return incoming;
  if (current.some((m) => m.id === incoming.at(-1).id)) return current;
  return incoming.at(-1).time > last.time ? incoming : current;
}
