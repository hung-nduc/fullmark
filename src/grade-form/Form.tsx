import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { en, vi } from "../core/i18n";
import type { LookStore } from "../page/Appearance";
import { Bar } from "./Bar";
import { BlankCard, Card } from "./Card";
import { Dialog } from "./Dialog";
import type { GradeData } from "./data";
import { Footbar, SavedCard } from "./Foot";
import { Side } from "./Side";
import type { PageT } from "./shared";
import type { GradeState } from "./state";

/** What `applyLook` sets on a document root: the form's look, which its frame copies. */
const LOOK_ATTRIBUTES = ["data-theme", "data-size", "data-font"] as const;

export function Form({
  state,
  store,
  data,
}: {
  state: GradeState;
  store: LookStore;
  data: GradeData;
}): ComponentChildren {
  const t: PageT = data.uiLang === "vi" ? vi.page : en.page;
  const done = state.saved.value !== null;
  const item = state.all.find((q) => q.id === state.current.value);
  const isBlank = item !== undefined && data.unanswered.includes(item);
  // a question opened by the sidebar or the keys starts at the top of its card
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.current.value, done, state.marked.value]);
  // the frame is made the first time the row is chosen and kept (hidden) after, so the replay keeps its scroll and filter
  const made = useRef(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const marked = state.marked.value && !done;
  if (marked) made.current = true;
  // the frame follows the form's look (G103): its theme, text size and font are the form's own, set when it loads and
  // whenever they change; the frame's page sets none and stores none
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const root = document.documentElement;
    const copy = (): void => {
      const target = el.contentDocument?.documentElement;
      if (!target) return;
      for (const name of LOOK_ATTRIBUTES) {
        const value = root.getAttribute(name);
        if (value === null) target.removeAttribute(name);
        else target.setAttribute(name, value);
      }
    };
    copy();
    el.addEventListener("load", copy);
    const watch = new MutationObserver(copy);
    watch.observe(root, { attributes: true, attributeFilter: [...LOOK_ATTRIBUTES] });
    return () => {
      el.removeEventListener("load", copy);
      watch.disconnect();
    };
  }, [made.current]);
  const phone = state.phone.value;
  // on a phone an open sidebar takes the screen: what is under it is not there (as Review's)
  const covered = phone && state.sidebar.value && !done;
  return (
    <div
      class="fm-quiz fm-grade"
      data-quiz={data.quizId}
      data-phase={done ? "saved" : "grading"}
      data-phone={phone ? "true" : undefined}
    >
      <Bar state={state} store={store} t={t} />
      <div class="fm-body" data-side={state.sidebar.value && !done ? "open" : "closed"}>
        <main
          class="fm-main"
          lang={data.uiLang}
          aria-label={marked ? state.r.autoHead : undefined}
          data-covered={covered ? "true" : undefined}
          data-marked={marked ? "" : undefined}
        >
          {made.current ? (
            <iframe
              ref={frame}
              class="fm-grade-frame"
              data-frame="marked"
              src="./marked"
              title={state.r.markedTitle(data.auto.count)}
              hidden={!marked}
            />
          ) : null}
          {done ? (
            <SavedCard state={state} />
          ) : marked || item === undefined ? null : isBlank ? (
            <BlankCard key={item.id} state={state} item={item} />
          ) : (
            <Card key={item.id} state={state} item={item} t={t} />
          )}
        </main>
        {state.sidebar.value && !done ? <Side state={state} t={t} /> : null}
      </div>
      {phone && !done ? <Footbar state={state} covered={covered} /> : null}
      <Dialog state={state} />
    </div>
  );
}
