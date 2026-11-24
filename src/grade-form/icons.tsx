/** Line icons of the form's own (the page's icon set stays as it is, so a shared page does not change). */
export const EraserIcon = () => (
  <svg
    class="fm-svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M3 17l9-10 8 7-5 6H8zM9 21h12" />
  </svg>
);
export const TrashIcon = () => (
  <svg
    class="fm-svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
  </svg>
);

/** The four-point sparkle with its small star: the mark of a pre-filled value everywhere (the GradeAI board's `sparkle`). */
const SPARKLE =
  "M10 2.5l1.9 5.6 5.6 1.9-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9zM18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z";
/** The sparkle's main star, and a pencil where its small star sits (the board's `sparkleMain` and `penSmall`). */
const SPARKLE_MAIN = "M10 2.5l1.9 5.6 5.6 1.9-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9z";
const PEN_SMALL = "M13.2 23.2l.8-3.3 6.4-6.4a1.7 1.7 0 0 1 2.4 2.4l-6.4 6.4z";

export const Sparkle = ({ size = 14 }: { size?: number }) => (
  <svg class="fm-svg fm-spark" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={SPARKLE} />
  </svg>
);
/** An AI's grade, adjusted: one drawing, the main star and the pencil haloed in the row's wash. */
export const SparklePen = ({ size = 18 }: { size?: number }) => (
  <svg class="fm-svg fm-spark-pen" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path class="fm-spark-main" d={SPARKLE_MAIN} />
    <path class="fm-spark-small" d={PEN_SMALL} />
  </svg>
);
/** A person's grade, adjusted: the pencil alone. */
export const PenIcon = ({ size = 15 }: { size?: number }) => (
  <svg
    class="fm-svg fm-pen"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z" />
    <path d="M13.5 6.5l4 4" />
  </svg>
);

/** The card badge's icon (RubricPhone's `ICON`): a clock for waiting and half graded, a mark for a note, a tick for graded. */
const BADGE_ICONS: Record<string, string> = {
  none: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  half: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  blank: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  note: "M12 7v6M12 17v.01",
  done: "M5 12.5l4.5 4.5L19 7",
  // a graded card shows the replay's result badge (COMMANDS.md, `quiz grade`, "The card's state"): RubricC's icons
  correct: "M5 12.5l4.5 4.5L19 7",
  partial: "M12 4a8 8 0 0 1 0 16z",
  incorrect: "M6 6l12 12M18 6L6 18",
};
export function BadgeIcon({ condition }: { condition: string }) {
  return (
    <svg
      class="fm-svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={BADGE_ICONS[condition]} />
    </svg>
  );
}

const svg = {
  class: "fm-svg",
  fill: "none",
  stroke: "currentColor",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;
export const CheckIcon = ({ size = 14 }: { size?: number }) => (
  <svg {...svg} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke-width="3">
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);
export const BangIcon = () => (
  <svg {...svg} aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" stroke-width="3">
    <path d="M12 5v9M12 19v.01" />
  </svg>
);
/** Half graded: a ring with one fixed arc (about a third), "started", never a half and never a spinner (Grade board). */
export const RingIcon = ({ size = 16 }: { size?: number }) => (
  <svg {...svg} aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" stroke-width="2.5">
    <circle cx="8" cy="8" r="6" class="fm-ring-track" />
    <circle cx="8" cy="8" r="6" pathLength="100" stroke-dasharray="30 100" transform="rotate(-90 8 8)" />
  </svg>
);
export const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg
    {...svg}
    aria-hidden="true"
    width="12"
    height="12"
    viewBox="0 0 24 24"
    stroke-width="3"
    data-open={open ? "" : undefined}
  >
    <path d="M7 9l5 6 5-6" />
  </svg>
);
export const CloseIcon = () => (
  <svg {...svg} aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke-width="2">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const stateIcon = (c: "none" | "half" | "note" | "done") =>
  c === "done" ? <CheckIcon /> : c === "half" ? <RingIcon /> : c === "note" ? <BangIcon /> : null;
