const MAX_PREVIEWS = 6;
export const isMovie = (path: string) =>
  /\.(mp4|m4v|webm|mov|ogv)$/i.test(path);
const isImage = (path: string) => /\.(png|jpe?g|gif|webp|avif)$/i.test(path);

/** Read single-backtick file mentions, not links or fenced code examples. */
export function paths(text: string) {
  const found = new Set<string>();
  let fence: string | undefined;
  for (const line of text.split(/\r?\n/)) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker)
        fence = undefined;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    for (const [, path] of line.matchAll(/(?<!`)`([^`]+)`(?!`)/g)) {
      if (
        !path ||
        path.length > 2048 ||
        /[:\\?#\x00-\x1f]|^~|^\/\//.test(path) ||
        path.split("/").includes("..")
      )
        continue;
      if (isMovie(path) || isImage(path)) found.add(path);
      if (found.size === MAX_PREVIEWS) return [...found];
    }
  }
  return [...found];
}
