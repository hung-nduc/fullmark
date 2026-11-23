import { useEffect } from "preact/hooks";
import { Icon } from "../icons";
import type { PageMessages } from "../questions/shared";
import { PaperRing } from "../Ring";
import type { QuizState, Store } from "../store";
import { papersOf } from "./info";

/** The option of the paper whose map shows takes the focus (`P`, and the list opening). */
export const focusPaper = (): void => {
  if (typeof document === "undefined") return;
  const el = document.querySelector<HTMLElement>(".fm-quiz:not([hidden]) .fm-plist-menu [aria-current=true]");
  el?.scrollIntoView({ block: "nearest" });
  el?.focus();
};

/**
 * The paper list at the top of a bundle's map, the hybrid ("Moving between papers", G8): a button drawn as the map's
 * chosen part card, and its drop-down of the papers, each with its ring or lock, its state and its parts, the course's
 * home at its foot. Choosing a paper only changes which map shows under it.
 */
export function PaperList({ t, store, here }: { t: PageMessages; store: Store; here: QuizState }) {
  const open = store.paperList.value;
  const xs = papersOf(store);
  const b = t.bundle;
  const shown = store.mapPaper.value ?? here.page.id;
  const cur = xs.find((x) => x.id === shown) ?? xs[0];
  useEffect(() => {
    if (open) focusPaper();
  }, [open]);
  if (cur === undefined) return null;
  const close = (): void => {
    store.paperList.value = false;
    setTimeout(() => document.querySelector<HTMLElement>(".fm-quiz:not([hidden]) [data-action=papers]")?.focus(), 0);
  };
  return (
    <div class="fm-plist">
      <button
        type="button"
        class="fm-plist-button"
        data-action="papers"
        aria-expanded={open}
        aria-keyshortcuts="P"
        title={b.keyP}
        onClick={() => {
          store.paperList.value = !open;
        }}
      >
        <PaperRing x={cur} />
        <span class="fm-plist-text">
          <span class="fm-plist-sub">
            {b.paperOf(cur.n, xs.length)} · {cur.text}
          </span>
          <strong class="fm-cut">{cur.state.page.title}</strong>
        </span>
        <Icon name="chevron" size={16} stroke={2.5} />
      </button>
      {open ? (
        <nav
          class="fm-plist-menu"
          aria-label={b.papers}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            // the list closes first; the sidebar stays
            e.preventDefault();
            close();
          }}
        >
          {xs.map((x) => {
            const name = b.paperTitle(x.n, x.state.page.title);
            const parts = x.parts.length > 1 ? x.parts.length : 0;
            return (
              <button
                key={x.id}
                type="button"
                class="fm-plist-option"
                data-paper={x.id}
                aria-current={x.id === cur.id ? "true" : undefined}
                disabled={x.locked}
                title={name}
                onClick={() => {
                  store.mapPaper.value = x.id;
                  close();
                }}
              >
                <PaperRing x={x} />
                <span class="fm-plist-text">
                  <strong class="fm-cut">{name}</strong>
                  <span class="fm-plist-sub">
                    {[
                      x.text,
                      ...(parts > 0 ? [t.partsCount(parts)] : []),
                      ...(x.id === here.page.id ? [b.here] : []),
                    ].join(" · ")}
                  </span>
                </span>
              </button>
            );
          })}
          <button type="button" class="fm-plist-home" data-action="course-home" onClick={() => store.go(null)}>
            <Icon name="back" size={16} stroke={2.5} />
            {b.home}
          </button>
        </nav>
      ) : null}
    </div>
  );
}
