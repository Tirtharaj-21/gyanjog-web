const EMBED_HOSTS = new Set(["www.youtube.com", "youtube.com", "www.youtube-nocookie.com"]);
const VIDEO_ID = /^[\w-]{11}$/;
const PLAYLIST_ID = /^[\w-]{12,64}$/;

export const isYouTubeId = (value) => VIDEO_ID.test(value);

// Accepts only https YouTube embed links and rebuilds the URL from its validated
// IDs, so nothing else from the stored value reaches the iframe. Returns null otherwise.
export function parseYouTubeEmbed(link) {
  let url;
  try {
    // Some stored links were HTML-escaped ("&amp;list=...").
    url = new URL(String(link).trim().replace(/&amp;/g, "&"));
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !EMBED_HOSTS.has(url.host)) return null;

  const id = url.pathname.match(/^\/embed\/([^/]+)\/?$/)?.[1];
  const listParam = url.searchParams.get("list") ?? "";
  const list = PLAYLIST_ID.test(listParam) ? listParam : null;

  // "videoseries" is also 11 characters long, so check for playlists first.
  if (id === "videoseries") {
    return list && {
      videoId: null,
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${list}`,
      watchUrl: `https://www.youtube.com/playlist?list=${list}`,
    };
  }
  if (!id || !isYouTubeId(id)) return null;
  return {
    videoId: id,
    embedUrl: `https://www.youtube.com/embed/${id}${list ? `?list=${list}` : ""}`,
    watchUrl: `https://www.youtube.com/watch?v=${id}${list ? `&list=${list}` : ""}`,
  };
}
