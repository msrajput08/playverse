// Called only by the owner report, or by its short-lived signed request.
export async function usage(env, start, end, send = fetch) {
  const missing = ["CF_ACCOUNT_ID", "CF_ANALYTICS_TOKEN"].filter(
    (k) => !env[k]?.trim(),
  );
  if (missing.length) return { status: "Missing " + missing.join(", ") };
  const script = env.CF_SCRIPT_NAME || "playverse";
  if (!Number.isFinite(start + end) || end <= start || start > Date.now())
    return { status: "Invalid reporting range" };
  const query = `query WorkerUsage($account: string!, $script: string!, $start: Time!, $end: Time!){
 viewer{accounts(filter:{accountTag:$account}){workersInvocationsAdaptive(limit:1,filter:{scriptName:$script,datetime_geq:$start,datetime_leq:$end}){sum{requests errors}}}}}`;
  try {
    const response = await send(
      "https://api.cloudflare.com/client/v4/graphql",
      {
        method: "POST",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + env.CF_ANALYTICS_TOKEN.trim(),
        },
        body: JSON.stringify({
          query,
          variables: {
            account: env.CF_ACCOUNT_ID.trim(),
            script,
            start: new Date(start).toISOString(),
            end: new Date(Math.min(end - 1, Date.now())).toISOString(),
          },
        }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if ([401, 403].includes(response.status))
      return { status: "Token or account permissions denied" };
    if (response.status === 429) return { status: "Cloudflare rate limit" };
    if (!response.ok) return { status: "Cloudflare HTTP " + response.status };
    const data = await response.json();
    if (data.errors?.length) {
      const reason = data.errors.map((e) => e.message).join(" ");
      return {
        status: /permission|forbidden|authori|token|access denied/i.test(reason)
          ? "Check account and Analytics Read permission"
          : /range|interval|older|duration|timeframe|date|retention/i.test(
                reason,
              )
            ? "Date range unavailable on this plan"
            : "GraphQL query failed",
      };
    }
    const account = data.data?.viewer?.accounts?.[0];
    if (!account) return { status: "Account inaccessible" };
    const sum = account.workersInvocationsAdaptive?.[0]?.sum;
    if (!sum) return { status: "No data for " + script + " in this range" };
    if (![sum.requests, sum.errors].every((n) => Number.isFinite(n) && n >= 0))
      return { status: "Incomplete Cloudflare response" };
    return {
      status: "Connected",
      script,
      requests: sum.requests,
      errors: sum.errors,
    };
  } catch (e) {
    return {
      status:
        e.name === "TimeoutError"
          ? "Cloudflare timed out"
          : "Cloudflare API unavailable",
    };
  }
}
