import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Copy,
  Check,
} from "lucide-react";
import { codes, slugs, pathFor } from "../src/catalog.js";
import { service } from "../src/hosts.js";
import "@fontsource-variable/outfit";
import "./style.css";
import { message } from "./words.js";

const minPasswordLength = 8;
const query = new URLSearchParams(location.search);
const lang = codes.includes(query.get("lang")) ? query.get("lang") : "en";
const t = (key) => message(key, lang);
const i = Number(query.get("page"));
const back = pathFor(
  lang,
  Number.isInteger(i) && i >= 0 && i < slugs.length ? i : 0,
);
const rated = query.get("rated") === "1";
const returnURL = back + (rated ? "?rated=1#online" : location.hash);
const legacy =
  service +
  "/signin-with-chatgpt?return_to=" +
  encodeURIComponent(back + (rated ? "#online" : "")) +
  (location.hash.startsWith("#invite=") ? location.hash : "");
const initial = ["register", "reset", "logout"].includes(query.get("mode"))
  ? query.get("mode")
  : "login";
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
const enc = new TextEncoder();
async function derive(email, password) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode("PlayVerse v1/" + email),
      iterations: 600000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
function Account() {
  const [mode, change] = useState(initial),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [show, see] = useState(false),
    [code, remember] = useState(""),
    [copied, copy] = useState(false);
  const reset = mode === "reset",
    login = mode === "login",
    logout = mode === "logout";
  const title = login
    ? "Sign in"
    : reset
      ? "Reset password"
      : logout
        ? "Sign out"
        : "Create account";
  function switchTo(mode) {
    change(mode);
    fail("");
    see(false);
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const body = { op: mode };
    wait(true);
    fail("");
    try {
      if (!logout) {
        const password = form.get("password");
        if (!login && password !== form.get("confirm")) return fail("mismatch");
        if (
          !login &&
          (Array.from(password).length < minPasswordLength || !password.trim())
        )
          return fail("length");
        body.email = form.get("email").trim().toLowerCase();
        body.proof = await derive(body.email, password);
        if (reset) body.code = form.get("code");
      }
      const res = await fetch("/api/account", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
      const result = await res.json();
      if (!res.ok || !result.ok)
        return fail(
          res.status === 429
            ? "rate"
            : res.status === 409
              ? "duplicate"
              : res.status === 401
                ? reset
                  ? "invalidCode"
                  : "invalid"
                : res.status === 400
                  ? "malformed"
                  : "network",
        );
      try {
        localStorage.removeItem("pv2-legacy");
        localStorage.setItem("pv2-auth", crypto.randomUUID());
      } catch {}
      if (!logout && !document.cookie.includes("__Host-pv-change="))
        fail("cookies");
      if (result.code) {
        remember(result.code);
        return;
      }
      if (logout || document.cookie.includes("__Host-pv-change="))
        location.replace(logout ? back : returnURL);
    } catch {
      fail("network");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <a className="brand" href={back}>
        <img src="/knight.svg" alt="" />
        PlayVerse <span>Chess</span>
      </a>
      <section>
        {code ? (
          <>
            <KeyRound className="symbol" />
            <h1>{t("save")}</h1>
            <p>{t("recoveryNote")}</p>
            <div className="code">
              <code dir="ltr">{code}</code>
              <button
                aria-label={t("copy")}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code);
                    copy(true);
                  } catch {
                    fail("manual");
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
              </button>
            </div>
            {error && <p role="alert">{t(error)}</p>}
            <a className="primary" href={returnURL}>
              {t("continue")}
              <ArrowRight />
            </a>
          </>
        ) : (
          <>
            <h1>{t(title)}</h1>
            <p>
              {t(
                login
                  ? "welcome"
                  : logout
                    ? "leaving"
                    : reset
                      ? "resetHelp"
                      : "join",
              )}
            </p>
            <form onSubmit={submit} method="post">
              {!logout && (
                <>
                  <label>
                    {t("email")}
                    <input
                      name="email"
                      type="email"
                      dir="ltr"
                      maxLength={254}
                      autoComplete="username"
                      required
                      placeholder="you@example.com"
                      autoCapitalize="none"
                      spellCheck="false"
                    />
                  </label>
                  {reset && (
                    <label>
                      {t("code")}
                      <input
                        name="code"
                        dir="ltr"
                        required
                        autoComplete="off"
                        spellCheck="false"
                        maxLength={60}
                      />
                    </label>
                  )}
                  <label>
                    {t(reset ? "new" : "password")}
                    <span className="field">
                      <input
                        key={mode}
                        dir="ltr"
                        name="password"
                        type={show ? "text" : "password"}
                        autoComplete={
                          login ? "current-password" : "new-password"
                        }
                        required
                        minLength={login ? 1 : minPasswordLength}
                        maxLength={128}
                        spellCheck="false"
                      />
                      <button
                        type="button"
                        aria-label={t(show ? "hide" : "show")}
                        onClick={() => see(!show)}
                      >
                        {show ? <EyeOff /> : <Eye />}
                      </button>
                    </span>
                  </label>
                  {!login && (
                    <>
                      <small>{t("length")}</small>
                      <label>
                        {t("confirm")}
                        <input
                          type={show ? "text" : "password"}
                          dir="ltr"
                          name="confirm"
                          minLength={minPasswordLength}
                          autoComplete="new-password"
                          maxLength={128}
                          required
                        />
                      </label>
                    </>
                  )}
                  {login && (
                    <button
                      className="forgot"
                      type="button"
                      disabled={busy}
                      onClick={() => switchTo("reset")}
                    >
                      {t("forgot")}
                    </button>
                  )}
                </>
              )}
              {error && <p role="alert">{t(error)}</p>}
              <button className="primary" disabled={busy} aria-busy={busy}>
                {busy ? t("wait") : t(title)}
                <ArrowRight />
              </button>
            </form>
            {!logout && (
              <div className="other">
                <button
                  disabled={busy}
                  onClick={() => switchTo(login ? "register" : "login")}
                >
                  {t(login ? "Create account" : "Sign in")}
                </button>
                {login && (
                  <a
                    href={legacy}
                    onClick={() => {
                      try {
                        localStorage.setItem(
                          "pv2-legacy",
                          String(Date.now() + 14 * 86400000),
                        );
                      } catch {}
                    }}
                  >
                    {t("old")}
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </section>
      {!code && (
        <div className="account-links" lang="en" dir="ltr">
          <a href="/privacy/" target="_blank" rel="noreferrer">Privacy policy</a>
          <a href="/terms/" target="_blank" rel="noreferrer">Terms of use</a>
        </div>
      )}
      {!code && (
        <a className="back" href={returnURL}>
          <ArrowLeft />
          {t("back")}
        </a>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<Account />);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
