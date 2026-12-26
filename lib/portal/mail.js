import "server-only";
import nodemailer from "nodemailer";
import { siteConfig } from "@/constants/siteConfig";

// Links in emails use SITE_URL, never the request's Host header, so a forged Host
// cannot make the reset link point to another site.
export function siteUrl(path) {
  return new URL(path, process.env.SITE_URL || siteConfig.url).toString();
}

// True when an SMTP server is set up (SMTP_HOST, SMTP_USER and SMTP_PASSWORD).
export function mailConfigured() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD } = process.env;
  return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASSWORD);
}

// Why email is not set up: the names of the empty settings (never their values).
export function missingMailSettings() {
  return ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"].filter((name) => !process.env[name]);
}

// A short, clear reason for a failed send, for Head Office screens and logs. It contains the
// mail server's error code and reply, never a password or the message text.
export function mailErrorReason(error) {
  const code = error?.code ?? "";
  const reply = String(error?.response ?? "").replace(/\s+/g, " ").slice(0, 80);
  if (code === "EAUTH") return `the mail server refused the login: check SMTP_USER and SMTP_PASSWORD (${reply || code})`;
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNREFUSED"].includes(code)) {
    return `the mail server could not be reached: check SMTP_HOST and SMTP_PORT (${code})`;
  }
  if (code === "ETLS") return "the secure connection failed: check SMTP_PORT and SMTP_SECURE (ETLS)";
  if (code === "EENVELOPE") return `the mail server refused the sender or the recipient (${reply || code})`;
  const status = Number(error?.responseCode);
  if (status >= 400 && status < 500) return `temporary mail server error, try again later (${reply || status})`;
  if (status >= 500) return `the mail server rejected the email (${reply || status})`;
  return `unexpected error (${code || error?.name || "unknown"})`;
}

// Sends one email through the domain's SMTP server (StackMail: smtp.stackmail.com, port 465 SSL or
// 587 STARTTLS, logged in with a full gyanjog.org mailbox address and its password). The sender is
// always SMTP_FROM (or the mailbox itself), never a visitor's address; replyTo lets the reader
// answer the visitor directly. Resolves with the server's answer once it accepted the message;
// throws if it refused it (wrong password, rejected recipient, timeout ...).
export async function sendMail({ to, subject, text, html, replyTo }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP is not configured");
    // The text is never printed: it can hold a temporary password or a reset link.
    console.info(`[dev] Email "${subject}" not sent: SMTP_HOST is not set`);
    return null;
  }
  const port = Number(SMTP_PORT) || 465;
  const secure = SMTP_SECURE ? SMTP_SECURE === "true" : port === 465;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    // Port 587: never send the password before STARTTLS (a local test server is the only exception).
    requireTLS: !secure && !["127.0.0.1", "localhost"].includes(SMTP_HOST),
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  const info = await transport.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to,
    subject,
    text,
    ...(html && { html }),
    ...(replyTo && { replyTo }),
  });
  if (!info.accepted?.length || info.rejected?.length) throw new Error("The mail server did not accept the recipient");
  return { messageId: info.messageId, response: info.response };
}
