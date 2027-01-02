import { origin as cloudflare } from "./catalog";
import { vercel } from "./hosts";

// The game authority and the WebSocket relay stay on their existing hosts.
export const onVercel = import.meta.env.MODE === "vercel";
export const origin = onVercel ? vercel : cloudflare;
export const preview = onVercel && location.origin !== vercel;
