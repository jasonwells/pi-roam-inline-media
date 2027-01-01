import { MediaDeck } from "./gallery.tsx";
import { defineFacet, checkValue, SessionId } from "@earendil-works/pi-roam/v1";
import { Files } from "@earendil-works/pi-roam/v1/files";
import {
  Components,
  componentOf,
  useHeld,
  useAction,
} from "@earendil-works/pi-roam/v1/web";
import {
  AnswerFoot,
  type AnswerFootProps,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { useEffect, useMemo, useRef, useState } from "react";
import { paths } from "./paths.ts";

function Foot(props: AnswerFootProps) {
  const media = useMemo(
    () => paths(props.answer.markdown),
    [props.answer.markdown],
  );
  return (
    <>
      {media.length > 0 && <Block key={props.answer.key} media={media} />}
      <props.BuiltIn {...props} />
    </>
  );
}
function Block({ media }: { media: string[] }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [session, set] = useState<SessionId>();
  useEffect(() => {
    const node = anchor.current;
    const parent = node?.closest(
      "[data-coding-session],[data-transcript-session]",
    );
    const id =
      parent?.getAttribute("data-coding-session") ??
      parent?.getAttribute("data-transcript-session");
    if (!node || !id || checkValue(SessionId, id) !== undefined) return;
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          watcher.disconnect();
          set(id as SessionId);
        }
      },
      { rootMargin: "240px" },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return (
    <div ref={anchor} style={{ minHeight: 1 }}>
      {session && <Gallery session={session} media={media} />}
    </div>
  );
}
function Gallery({ session, media }: { session: SessionId; media: string[] }) {
  const location = useConversationLocation(session, undefined);
  const where = location.kind === "ready" ? location.chosen : null;
  const hold = useHeld(
    Files,
    where ? { workspace: session, machine: where.machine } : undefined,
    [] as const,
  );
  const ready = hold.kind === "ready" ? hold.held : undefined;
  const { overlap } = useAction(ready);
  const files = ready?.plain;
  const [urls, set] = useState<Record<string, string>>({});

  const folder = where?.folder;
  useEffect(() => {
    set({});
    if (!files || !folder) return;
    let live = true;
    for (const name of media) {
      const path = name.startsWith("/")
        ? name
        : folder.replace(/\/$/, "") + "/" + name;
      void overlap((ctx) => files.download({ path, lasts: "day" }, ctx)).then(
        (r) => {
          if (live && r.kind === "done")
            set((prev) => ({ ...prev, [name]: r.value.url }));
        },
      );
    }
    return () => {
      live = false;
    };
  }, [files, folder, media, overlap]);
  if (!ready) return null;
  return (
    <MediaDeck
      items={media.flatMap((name) =>
        urls[name] ? [{ name, url: urls[name]! }] : [],
      )}
    />
  );
}
export default defineFacet((_host, self) => {
  self.contribute(Components, [
    componentOf(AnswerFoot, Foot, { replaces: true }),
  ]);
});
