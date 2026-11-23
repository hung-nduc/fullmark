import { arcsOf } from "./bundle/logic";
import { Icon } from "./icons";
import { ringOf } from "./map";

/** The completion ring of a part tab: the arc for the share answered; every question answered, a disc with the tick cut out. */
export function Ring({ answered, total }: { answered: number; total: number }) {
  const { dash, done } = ringOf(answered, total);
  return (
    <svg
      class="fm-ring"
      width="28"
      height="28"
      viewBox="0 0 28 28"
      aria-hidden="true"
      data-done={done ? "true" : undefined}
    >
      <circle cx="14" cy="14" r="10" fill="none" stroke="var(--line)" stroke-width="3" />
      <circle
        class="fm-ring-arc"
        cx="14"
        cy="14"
        r="10"
        fill="none"
        stroke="var(--accent)"
        stroke-width="3"
        stroke-dasharray={dash}
        transform="rotate(-90 14 14)"
      />
      {done ? <circle cx="14" cy="14" r="12" fill="var(--accent)" /> : null}
      {done ? (
        <path
          d="M9 14.5l3.5 3.5L19 11"
          fill="none"
          stroke="var(--card)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      ) : null}
    </svg>
  );
}

/** What a paper's sign needs: locked, submitted, and its parts' questions and answers in the plan's order. */
export type RingOf = { locked: boolean; done: boolean; parts: { n: number; got: number }[] };

/**
 * A paper's sign, the same wherever it shows (G8, G21): the lock for a locked paper, the disc with its tick for a
 * submitted one, the plain ring for a paper without parts, else one arc per part.
 */
export function PaperRing({ x }: { x: RingOf }) {
  if (x.locked) return <Icon name="lock" size={26} />;
  const total = x.parts.reduce((s, p) => s + p.n, 0);
  if (x.done || x.parts.length < 2) {
    return <Ring answered={x.done ? total : x.parts.reduce((s, p) => s + p.got, 0)} total={total} />;
  }
  return (
    <svg class="fm-ring" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" data-segments={x.parts.length}>
      {arcsOf(x.parts).map((a, i) => (
        <g key={i} transform="rotate(-90 14 14)" fill="none" stroke-width="3" stroke-dashoffset={a.off}>
          <circle cx="14" cy="14" r="10" stroke="var(--line)" stroke-dasharray={a.track} />
          <circle cx="14" cy="14" r="10" stroke="var(--accent)" stroke-dasharray={a.fill} />
        </g>
      ))}
    </svg>
  );
}
