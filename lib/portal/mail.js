import "server-only";
import nodemailer from "nodemailer";
import { siteConfig } from "@/constants/siteConfig";

// Links in emails use SITE_URL, never the request's Host header, so a forged Host
// cannot make the reset link point to another site.
export function siteUrl(path) {
  return new URL(path, process.env.SITE_URL || siteConfig.url).toString();
}

export async function sendMail({ to, subject, text }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP is not configured");
    console.info(`[dev] Email to ${to} not sent (SMTP_HOST is not set):\n${subject}\n${text}`);
    return;
  }
  const port = Number(SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
  await transport.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to,
    subject,
    text,
    signal: AbortSignal.timeout(20000),
  });
}
