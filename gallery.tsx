import { isMovie } from "./paths.ts";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./gallery.module.css";

type Item = { name: string; url: string };
export function MediaDeck({ items }: { items: Item[] }) {
  if (!items.length) return null;
  return (
    <div className={styles.deck} role="group" aria-label="Media previews">
      <div className={styles.grid} data-count={items.length}>
        {items.map((item) => (
          <Tile key={item.name} item={item} items={items} />
        ))}
      </div>
    </div>
  );
}

function Tile({ item, items }: { item: Item; items: Item[] }) {
  const [selected, select] = useState<string>();
  const [native, setNative] = useState(false);
  const [modal, setModal] = useState(false);
  const expanded = native || modal;
  const active =
    (expanded && items.find((entry) => entry.name === selected)) || item;
  const index = items.indexOf(active);
  const { name, url } = active;
  const title = name.split("/").pop() || name;
  const movie = isMovie(title);
  const frame = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const height = useRef(0);
  const [failure, setFailed] = useState<string>();
  const resume = useRef<{
    time: number;
    playing: boolean;
    volume: number;
    muted: boolean;
  } | null>(null);
  const multiple = expanded && items.length > 1;
  const stage = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = rail.current,
      thumb = strip?.children[index];
    if (!multiple || !strip || !(thumb instanceof HTMLElement)) return;
    strip.scrollTo({
      left: thumb.offsetLeft + (thumb.offsetWidth - strip.clientWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [multiple, index, items.length, modal]);
  const move = useCallback(
    (step: number) => {
      frame.current?.querySelector("video[controls]")?.pause();
      resume.current = null;
      select(items[(index + step + items.length) % items.length]!.name);
    },
    [items, index],
  );
  useSwipe(stage, multiple, movie, move);
  useEffect(() => {
    if (!expanded) select(undefined);
  }, [expanded]);
  useEffect(() => {
    const changed = () =>
      setNative(
        !!frame.current && document.fullscreenElement === frame.current,
      );
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      button.current?.focus({ preventScroll: true });
    }
  }, [modal]);
  function remember(parent: Element | null) {
    const v = parent?.querySelector("video[controls]");
    if (!v) return;
    resume.current = {
      time: v.currentTime,
      playing: !v.paused,
      volume: v.volume,
      muted: v.muted,
    };
    v.pause();
  }
  async function toggle() {
    if (modal) {
      dialog.current?.close();
      return;
    }
    if (native) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    const node = frame.current;
    if (!node) return;
    if (node.requestFullscreen && document.fullscreenEnabled) {
      try {
        await node.requestFullscreen();
        button.current?.focus({ preventScroll: true });
        return;
      } catch {
        /* Embedded browsers may not allow fullscreen. */
      }
    }
    if (node.isConnected) {
      height.current = node.getBoundingClientRect().height;
      remember(node);
      setModal(true);
    }
  }
  const content = (
    <>
      <div
        className={styles.stage}
        ref={stage}
        data-swipe={multiple ? "yes" : undefined}
      >
        {failure === url ? (
          <span>Preview unavailable</span>
        ) : movie ? (
          <video
            key={url}
            controls
            playsInline
            preload="metadata"
            aria-label={title}
            src={url + "#t=0.1"}
            onError={() => setFailed(url)}
            onPlay={(e) => {
              const v = e.currentTarget;
              frame.current?.parentElement
                ?.querySelectorAll("video")
                .forEach((other) => {
                  if (other !== v) other.pause();
                });
            }}
            onLoadedMetadata={(e) => {
              const saved = resume.current;
              if (!saved) return;
              resume.current = null;
              const v = e.currentTarget;
              v.currentTime = saved.time;
              v.volume = saved.volume;
              v.muted = saved.muted;
              if (saved.playing) void v.play().catch(() => {});
            }}
          />
        ) : (
          <button
            tabIndex={expanded ? -1 : 0}
            className={styles.photo}
            type="button"
            aria-label={(expanded ? "Close " : "Expand ") + title}
            onClick={toggle}
          >
            <img
              src={url}
              alt={title}
              loading="lazy"
              draggable={false}
              onError={() => setFailed(url)}
            />
          </button>
        )}
        {multiple &&
          ([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              className={styles.nav}
              data-side={step < 0 ? "left" : "right"}
              aria-label={step < 0 ? "Previous preview" : "Next preview"}
              onClick={() => move(step)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={step < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
              </svg>
            </button>
          ))}
      </div>
      <div
        className={styles.caption}
        data-carousel={multiple ? "yes" : undefined}
      >
        <div className={styles.info}>
          {movie && (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path fill="currentColor" d="M2 1v10l9-5z" />
            </svg>
          )}
          <span title={title} aria-live="polite">
            {multiple ? `${index + 1} / ${items.length} · ` : ""}
            {title}
          </span>
        </div>
        {multiple && (
          <div
            className={styles.rail}
            ref={rail}
            role="group"
            aria-label="Gallery thumbnails"
          >
            {items.map((entry, i) => {
              const file = entry.name.split("/").pop() || entry.name;
              const isVideo = isMovie(file);
              return (
                <button
                  key={entry.name}
                  type="button"
                  className={styles.thumb}
                  title={file}
                  aria-label={"Show " + file}
                  aria-pressed={index === i}
                  onClick={() => {
                    if (index !== i) move(i - index);
                  }}
                >
                  {isVideo ? (
                    <>
                      <video
                        aria-hidden="true"
                        tabIndex={-1}
                        muted
                        playsInline
                        preload="metadata"
                        src={entry.url + "#t=0.1"}
                      />
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        width="20"
                        height="20"
                      >
                        <circle cx="10" cy="10" r="10" fill="#000a" />
                        <path d="M7 5l8 5-8 5z" fill="white" />
                      </svg>
                    </>
                  ) : (
                    <img src={entry.url} alt="" draggable={false} />
                  )}
                </button>
              );
            })}
          </div>
        )}
        <button
          type="button"
          ref={button}
          className={styles.expand}
          onClick={toggle}
          title={expanded ? "Close" : "Fullscreen"}
          aria-label={expanded ? "Exit fullscreen" : "Fullscreen " + title}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path
              d={
                expanded
                  ? "M4 4l12 12M4 16L16 4"
                  : "M2 7V2h5m6 0h5v5M2 13v5h5m6 0h5v-5"
              }
            />
          </svg>
          {expanded ? "Close" : null}
        </button>
      </div>
    </>
  );
  return (
    <div
      className={styles.tile}
      style={modal ? { height: height.current } : undefined}
      ref={frame}
      data-full={native ? "yes" : undefined}
      onKeyDown={(event) => {
        if (
          !multiple ||
          event.target instanceof HTMLVideoElement ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey
        )
          return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          event.stopPropagation();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      {modal ? (
        <dialog
          className={styles.modal}
          aria-label={title}
          ref={dialog}
          onClose={() => {
            if (active === item) remember(dialog.current);
            else {
              dialog.current?.querySelector("video[controls]")?.pause();
              resume.current = null;
            }
            setModal(false);
            requestAnimationFrame(() =>
              button.current?.focus({ preventScroll: true }),
            );
          }}
        >
          {content}
        </dialog>
      ) : (
        content
      )}
    </div>
  );
}

/** Only capture single-finger horizontal swipes in the expanded media area. */
function useSwipe(
  stage: React.RefObject<HTMLDivElement | null>,
  multiple: boolean,
  movie: boolean,
  move: (step: number) => void,
) {
  useEffect(() => {
    const node = stage.current;
    if (!multiple || !node) return;
    let start: Touch | undefined;
    const cancel = () => {
      start = undefined;
    };
    function begin(e: TouchEvent) {
      cancel();
      const finger = e.touches[0];
      if (
        !finger ||
        e.touches.length !== 1 ||
        (window.visualViewport?.scale ?? 1) > 1.01
      )
        return;
      if (
        e.target instanceof Element &&
        e.target.closest("button") &&
        !e.target.closest("button")?.classList.contains(styles.photo)
      )
        return;
      // Keep the native video scrubber and bottom controls touchable.
      if (movie && finger.clientY > node!.getBoundingClientRect().bottom - 72)
        return;
      start = finger;
    }
    function track(e: TouchEvent) {
      const finger = e.touches[0];
      if (!start || e.touches.length !== 1 || !finger) return cancel();
      const dx = Math.abs(finger.clientX - start.clientX),
        dy = Math.abs(finger.clientY - start.clientY);
      if (dy > 12 && dy > dx) cancel();
    }
    function finish(e: TouchEvent) {
      const from = start,
        to = e.changedTouches[0];
      cancel();
      if (!from || !to || from.identifier !== to.identifier || e.touches.length)
        return;
      const dx = to.clientX - from.clientX,
        dy = to.clientY - from.clientY;
      if (
        Math.abs(dx) < Math.max(38, Math.min(72, node!.clientWidth * 0.12)) ||
        Math.abs(dx) < Math.abs(dy) * 1.5
      )
        return;
      if (e.cancelable) e.preventDefault();
      move(dx < 0 ? 1 : -1);
    }
    node.addEventListener("touchstart", begin, { passive: true });
    node.addEventListener("touchmove", track, { passive: true });
    node.addEventListener("touchend", finish, { passive: false });
    node.addEventListener("touchcancel", cancel);
    return () => {
      node.removeEventListener("touchstart", begin);
      node.removeEventListener("touchmove", track);
      node.removeEventListener("touchend", finish);
      node.removeEventListener("touchcancel", cancel);
    };
  }, [stage, multiple, movie, move]);
}
