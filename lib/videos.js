import "server-only";
import { cache } from "react";
import { query } from "@/lib/db";
import { isYouTubeId, parseYouTubeEmbed } from "@/lib/youtube";

// The URL segment only selects one of these fixed statements; it never becomes SQL.
// IDs are separate per table, so a record is identified by source + id.
const QUERIES = new Map([
  ["video", "SELECT link, title, type AS category, thumb FROM video WHERE id = ? LIMIT 1"],
  ["youtube", "SELECT link, title, subject AS category, date, time FROM youtube WHERE id = ? LIMIT 1"],
]);
const MAX_INT = 2147483647;

const CP1252 = new Map(
  Array.from({ length: 256 }, (_, byte) => [
    new TextDecoder("windows-1252").decode(Uint8Array.of(byte)),
    byte,
  ]),
);

// Bengali titles were saved as UTF-8 bytes in latin1 columns and read back garbled.
// Reverse that when the text is valid double-encoded UTF-8; otherwise leave it as is.
function repairEncoding(text) {
  const bytes = Array.from(text, (char) => CP1252.get(char));
  if (bytes.includes(undefined)) return text;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    return text;
  }
}

const clean = (value) => repairEncoding(String(value ?? "")).trim();

// Returns null for an unsupported source, an invalid id or a missing record.
export const getVideo = cache(async (source, id) => {
  const sql = QUERIES.get(source);
  if (!sql || !/^[1-9]\d{0,9}$/.test(id) || Number(id) > MAX_INT) return null;

  const [row] = await query(sql, [Number(id)]);
  if (!row) return null;

  const title = clean(row.title);
  const category = clean(row.category);
  const thumb = clean(row.thumb);
  const player = parseYouTubeEmbed(row.link);
  const imageId = isYouTubeId(thumb) ? thumb : player?.videoId;

  return {
    // Some titles are empty or were irrecoverably saved as "????".
    title: title && !title.includes("???") ? title : category || "Video",
    category,
    date: clean(row.date),
    time: clean(row.time),
    player,
    image: imageId ? `https://img.youtube.com/vi/${imageId}/hqdefault.jpg` : undefined,
  };
});
