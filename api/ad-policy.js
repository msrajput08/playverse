
export default function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");

  if (req.method !== "GET") {
    return res.status(405).end();
  }

  const country = String(
    req.headers["x-vercel-ip-country"] || ""
  ).trim().toUpperCase();

  const consentRequired = new Set([
    "AT", "BE", "BG", "HR", "CY", "CZ",
    "DK", "EE", "FI", "FR", "DE", "GR",
    "HU", "IE", "IT", "LV", "LT", "LU",
    "MT", "NL", "PL", "PT", "RO", "SK",
    "SI", "ES", "SE", "IS", "LI", "NO",
    "GB", "CH"
  ]);

  const eligibleCountries = new Set(
    (process.env.ADS_DEFAULT_ALLOWED_COUNTRIES || "")
      .split(",")
      .map(value => value.trim().toUpperCase())
      .filter(value => /^[A-Z]{2}$/.test(value))
  );

  const privacySignal =
    req.headers["sec-gpc"] === "1" ||
    req.headers["dnt"] === "1";

  const defaultAllowed =
    /^[A-Z]{2}$/.test(country) &&
    !privacySignal &&
    !consentRequired.has(country) &&
    eligibleCountries.has(country);

  return res.status(200).json({
    defaultAllowed
  });
}
