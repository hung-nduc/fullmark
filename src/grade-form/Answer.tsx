import { useState } from "preact/hooks";
import { Html } from "../page/questions/shared";
import type { GradeItem } from "./data";
import { reachable } from "./shared";
import type { GradeState } from "./state";

/** On a phone (G79): the answer open and the sample closed, each a `details` (RubricPhone), stacked. */
function PhoneAnswer({ state, item }: { state: GradeState; item: GradeItem }) {
  const { r } = state;
  const count = item.count === null ? "" : item.type === "essay" ? r.words(item.count) : r.lines(item.count);
  return (
    <>
      <details class="fm-grade-fold" data-fold="answer" open>
        <summary>{count === "" ? r.answer : `${r.answer} · ${count}`}</summary>
        {item.type === "code" ? (
          <pre class="fm-grade-fold-text" data-code lang={item.language ?? undefined}>
            {item.answer}
          </pre>
        ) : (
          <div class="fm-grade-fold-text">{item.answer}</div>
        )}
      </details>
      {item.sampleHtml === null ? null : (
        <details class="fm-grade-fold" data-fold="sample">
          <summary>{r.sample}</summary>
          <Html html={item.sampleHtml} class="fm-grade-fold-text" />
        </details>
      )}
    </>
  );
}

export function Answer({ state, item }: { state: GradeState; item: GradeItem }) {
  const { r } = state;
  const [showSample, setShowSample] = useState(false);
  if (state.phone.value) return <PhoneAnswer state={state} item={item} />;
  const hasSample = item.sampleHtml !== null;
  const open = hasSample && showSample;
  const toggle = hasSample ? (
    <button
      type="button"
      class="fm-button fm-grade-sample-button"
      data-action="sample"
      aria-pressed={open}
      onClick={() => setShowSample(!open)}
    >
      {open ? r.hideSample : r.showSample}
    </button>
  ) : null;
  return (
    <div class="fm-grade-answer" data-sample={open ? "open" : "closed"}>
      <div class="fm-grade-answer-head">
        <h2>{r.answer}</h2>
        <span class="fm-grade-count">
          {item.count === null ? "" : item.type === "essay" ? r.words(item.count) : r.lines(item.count)}
        </span>
        {open ? null : toggle}
      </div>
      {open ? (
        <div class="fm-grade-answer-head fm-grade-sample-head">
          <h2>{r.sample}</h2>
          {toggle}
        </div>
      ) : null}
      {item.type === "code" ? (
        <pre class="fm-grade-answer-text" {...reachable} data-code lang={item.language ?? undefined}>
          {item.answer}
        </pre>
      ) : (
        <div class="fm-grade-answer-text" {...reachable}>
          {item.answer}
        </div>
      )}
      {open ? (
        <section class="fm-grade-answer-text fm-grade-sample-text" {...reachable} aria-label={r.sample}>
          <Html html={item.sampleHtml as string} />
        </section>
      ) : null}
    </div>
  );
}

export function Sample({ state, item }: { state: GradeState; item: GradeItem }) {
  if (item.sampleHtml === null) return null;
  return (
    <details class="fm-grade-sample">
      <summary>{state.r.sample}</summary>
      <Html html={item.sampleHtml} />
    </details>
  );
}
