import assert from "node:assert/strict";
import test from "node:test";
import { paths, isMovie } from "../paths.ts";

test("preserves order, spaces, case and deduplicates", () => {
  assert.deepEqual(
    paths("`images/my photo.JPG` `/clips/one.mp4` `images/my photo.JPG`"),
    ["images/my photo.JPG", "/clips/one.mp4"],
  );
  assert.ok(isMovie("movie.M4V"));
  assert.ok(!isMovie("movie.mp4.png"));
});
test("skips examples including unfinished fences", () => {
  assert.deepEqual(paths("```sh\n`a.mp4`\n```\n`b.png`\n~~~\n`c.png`"), [
    "b.png",
  ]);
});
test("ignores external URLs, traversal, unsupported formats and unmarked paths", () => {
  assert.deepEqual(
    paths(
      "`https://example.org/x.jpg` `//host/x.jpg` `a/../b.png` `a.svg` `bad.gif?x` file.jpg",
    ),
    [],
  );
});
test("caps each answer at six previews", () => {
  const files = Array.from({ length: 9 }, (_, i) => `photo${i}.webp`);
  assert.deepEqual(
    paths(files.map((f) => "`" + f + "`").join(" ")),
    files.slice(0, 6),
  );
});
