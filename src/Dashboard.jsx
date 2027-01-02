import { useState, useEffect, useRef, useCallback } from "react";
import {
  Pencil,
  UserPlus,
  RefreshCw,
  Swords,
  Check,
  ShieldOff,
  CircleUserRound,
  Ellipsis,
  UsersRound,
} from "lucide-react";
import { t } from "./locale";
import { api } from "./ui";

export function useFriends(member, open) {
  const [rows, setRows] = useState([]);
  const [failed, setFailed] = useState(false);
  const sequence = useRef(0);
  const load = useCallback(async () => {
    if (!member) return;
    const request = ++sequence.current;
    try {
      const next = await api("friends");
      if (request === sequence.current) {
        setRows(next);
        setFailed(false);
      }
    } catch {
      if (request === sequence.current) setFailed(true);
    }
  }, [member]);
  useEffect(() => {
    if (!member) return;
    const onVisible = () => {
      if (!document.hidden) load();
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    const timer = open ? setInterval(onVisible, 12000) : null;
    return () => {
      sequence.current++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [member, open, load]);
  return {
    rows,
    load,
    failed,
    count: rows.filter((x) => x.invite || x.status === "incoming").length,
  };
}

const groups = [
  ["incoming", "Requests"],
  ["accepted", "Friends"],
  ["outgoing", "Sent"],
  ["blocked", "Blocked"],
];
function Contacts({ social, locked, play }) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [menu, setMenu] = useState("");
  const [busy, setBusy] = useState(false);
  const { rows, load, failed } = social;
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 3500);
    return () => clearTimeout(timer);
  }, [note]);
  async function update(action, ref) {
    if (busy) return;
    setBusy(true);
    setNote("");
    try {
      if (action === "add") {
        await api("addFriend", { name: name.trim().replace(/^@/, "") });
        setName("");
        setNote("Request sent");
      } else await api("friendAction", { action, ref });
      setMenu("");
    } catch (e) {
      setNote(
        e.status === 429
          ? "Try again later."
          : action === "add"
            ? "Check the username or try later."
            : "Request unavailable.",
      );
    } finally {
      await load();
      setBusy(false);
    }
  }
  return (
    <>
      <form
        className="pvEdit"
        onSubmit={(e) => {
          e.preventDefault();
          update("add");
        }}
      >
        <input
          aria-label={t("Friend’s username")}
          autoComplete="off"
          spellCheck="false"
          placeholder={t("Friend’s username")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={21}
          required
        />
        <button className="primary" disabled={busy || !name.trim()}>
          <UserPlus />
          {t("Add friend")}
        </button>
        <button type="button" aria-label={t("Refresh")} onClick={load}>
          <RefreshCw />
        </button>
      </form>
      {note &&
        (note !== "Request sent" ||
          rows.some((x) => x.status === "outgoing")) && (
          <small role="status">{t(note)}</small>
        )}
      {failed && <small role="alert">{t("Try again later.")}</small>}
      {!failed && !rows.length && (
        <div className="pvEmpty">
          <UsersRound />
          {t("Add friends by their exact username.")}
        </div>
      )}
      {groups.map(([key, label]) => {
        const list = rows
          .filter((x) => x.status === key)
          .sort((a, b) => Number(!!b.invite) - Number(!!a.invite));
        return (
          list.length > 0 && (
            <section key={key}>
              <h4>
                {t(label)} · {list.length}
              </h4>
              {list.map((row) => {
                const { ref, alias, invite } = row;
                const action = (op, label, icon) => (
                  <button disabled={busy} onClick={() => update(op, ref)}>
                    {icon}
                    {t(label)}
                  </button>
                );
                return (
                  <div key={ref} className="pvPerson">
                    <b dir="ltr">@{alias}</b>
                    <div>
                      {key === "incoming" && (
                        <>
                          {action("accept", "Accept", <Check />)}
                          {action("decline", "Decline")}
                        </>
                      )}
                      {key === "accepted" && (
                        <button
                          disabled={locked || busy}
                          className={invite ? "primary" : "tint"}
                          onClick={() => play(row)}
                        >
                          <Swords />
                          {invite
                            ? t("Join game") + " · " + invite.split(":")[0]
                            : t("Challenge")}
                        </button>
                      )}
                      {key === "outgoing" && action("cancel", "Cancel")}
                      {key === "blocked" ? (
                        action("unblock", "Unblock", <ShieldOff />)
                      ) : (
                        <button
                          aria-expanded={menu === ref}
                          aria-label={t("Manage") + " @" + alias}
                          onClick={() => setMenu(menu === ref ? "" : ref)}
                        >
                          <Ellipsis />
                        </button>
                      )}
                    </div>
                    {menu === ref && (
                      <div className="pvMore">
                        {key === "accepted" &&
                          action("remove", "Remove friend")}
                        {action("block", "Block")}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )
        );
      })}
    </>
  );
}

export function Dashboard({
  profile,
  stats,
  social,
  rename,
  locked,
  play,
  logout,
  children,
}) {
  const [tab, setTab] = useState("Overview");
  const [editing, edit] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      rename(await api("rename", { name: value }));
      try {
        localStorage.setItem("pv2-renamed", crypto.randomUUID());
      } catch {}
      edit(false);
    } catch (e) {
      setError(
        e.status === 409
          ? "Username taken."
          : e.status === 400
            ? "Choose another username."
            : "Try again later.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="pvDashboard">
      <div className="pvIdentity">
        <CircleUserRound />
        <strong dir="ltr">@{profile.alias}</strong>
        <button
          className="tint"
          disabled={locked || busy}
          onClick={() => {
            setError("");
            setValue(profile.alias.includes("-") ? "" : profile.alias);
            edit(!editing);
          }}
        >
          <Pencil />
          {t(
            editing
              ? "Cancel"
              : profile.alias.includes("-")
                ? "Set username"
                : "Edit",
          )}
        </button>
      </div>
      {editing && (
        <>
          <form className="pvEdit" onSubmit={submit}>
            <input
              aria-label={t("Username")}
              required
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              maxLength={20}
              pattern="[A-Za-z][A-Za-z0-9_]{2,19}"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={t("Username")}
              aria-describedby="username-help"
            />
            <button className="primary" disabled={busy || locked}>
              {t("Save")}
            </button>
          </form>
          <small id="username-help">
            {t("Public name · Start with A–Z, use 3–20 letters, digits or _.")}
          </small>
          {error && <small role="alert">{t(error)}</small>}
        </>
      )}
      <div className="tabs">
        {["Overview", "Friends", "History"].map((k) => (
          <button
            key={k}
            className={tab === k ? "active" : ""}
            aria-pressed={tab === k}
            onClick={() => setTab(k)}
          >
            {t(k)}
            {k === "Friends" && !!social.count && (
              <span className="pvCount">{social.count}</span>
            )}
          </button>
        ))}
      </div>
      {tab === "Overview" ? (
        <>
          <div className="pvRatings">
            {["Bullet", "Blitz", "Rapid"].map((mode) => (
              <span key={mode}>
                {mode} <b>{profile.ratings[mode.toLowerCase()]}</b>
              </span>
            ))}
          </div>
          <div className="pvStats">
            {[
              ["Level", stats.level],
              ["Solved", stats.solved],
              ["Bot wins", stats.wins],
            ].map(([label, n]) => (
              <span key={label}>
                {t(label)}
                <b>{n}</b>
              </span>
            ))}
          </div>
          {locked ? (
            <small>{t("Clocks run while you are away.")}</small>
          ) : (
            <a className="exit" href={logout} target="_top">
              {t("Sign out")}
            </a>
          )}
        </>
      ) : tab === "Friends" ? (
        <Contacts {...{ social, locked, play }} />
      ) : (
        children
      )}
    </div>
  );
}
