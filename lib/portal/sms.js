import "server-only";

// Sends a text message (SMS or WhatsApp) to an Indian mobile number. This is the only place that
// knows about the provider, so changing provider means changing this one function.
//
// Set in the environment (server only):
//   SMS_API_URL   the provider's HTTPS endpoint that accepts a JSON POST
//   SMS_API_KEY   sent as "Authorization: Bearer <key>"
//   SMS_SENDER    optional sender ID / WhatsApp number, passed through as "sender"
// The request body is { to: "91XXXXXXXXXX", message, sender }. Most providers (MSG91, Twilio via a
// small adapter, Gupshup, WATI ...) can be reached this way; adjust the body here if one needs
// another shape. Without SMS_API_URL nothing is sent and the result is "not_configured".
//
// Returns { status: "sent" | "failed" | "not_configured", detail }. Never throws, and never
// logs the message (it can contain a password).
export async function sendSms(phone, message) {
  const { SMS_API_URL, SMS_API_KEY, SMS_SENDER } = process.env;
  if (!SMS_API_URL) return { status: "not_configured", detail: "SMS not configured" };
  if (!/^[6-9]\d{9}$/.test(String(phone ?? ""))) return { status: "failed", detail: "No valid mobile number" };
  try {
    const url = new URL(SMS_API_URL);
    if (url.protocol !== "https:") return { status: "failed", detail: "SMS_API_URL must use https" };
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(SMS_API_KEY ? { Authorization: `Bearer ${SMS_API_KEY}` } : {}),
      },
      body: JSON.stringify({ to: `91${phone}`, message, ...(SMS_SENDER ? { sender: SMS_SENDER } : {}) }),
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return { status: "failed", detail: `SMS provider answered ${response.status}` };
    return { status: "sent", detail: "" };
  } catch (error) {
    return { status: "failed", detail: `SMS could not be sent (${error.name})` };
  }
}
