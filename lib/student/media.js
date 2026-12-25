import "server-only";
import { createHash } from "node:crypto";
import { getLessonVideoUrl } from "@/src/data/lessonVideos";

// Lesson videos stay on the media server (media.gyanjog.org). Signed students get a link that
// expires; db/media-server/htaccess.template makes Apache refuse links without a valid
// signature. The format must match that file exactly:
//   <video url>?e=<expiry YYYYMMDDHHMMSS in the media server's time zone>&t=<sha1 hex>
//   t = sha1(MEDIA_SIGNING_SECRET + url path + e)
// Without MEDIA_SIGNING_SECRET the plain address is used (only until the .htaccess is live).

const DEFAULT_HOURS = 6;

function expiryStamp(hours, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(Date.now() + hours * 3600 * 1000))
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}${parts.month}${parts.day}${parts.hour}${parts.minute}${parts.second}`;
}

export function signMediaUrl(address, { secret, hours, timeZone } = {}) {
  if (!address || !secret) return address;
  const url = new URL(address);
  const expires = expiryStamp(hours, timeZone);
  const token = createHash("sha1").update(`${secret}${url.pathname}${expires}`).digest("hex");
  url.search = `e=${expires}&t=${token}`;
  return url.toString();
}

const signingSecret = () => {
  const secret = process.env.MEDIA_SIGNING_SECRET || "";
  // Only letters and digits, because the secret is also written into the .htaccess expression.
  return /^[A-Za-z0-9]{32,128}$/.test(secret) ? secret : "";
};

export const mediaSigningEnabled = () => Boolean(signingSecret());

// Signed address of one lesson video, or null when LESSON_VIDEO_BASE_URL is not set.
export function getSignedLessonUrl(category, lesson) {
  return signMediaUrl(getLessonVideoUrl(category, lesson), {
    secret: signingSecret(),
    hours: Number(process.env.MEDIA_LINK_HOURS) || DEFAULT_HOURS,
    timeZone: process.env.MEDIA_SERVER_TIMEZONE || "Europe/London",
  });
}
