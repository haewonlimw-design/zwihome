import { useId } from "react";

/**
 * The Zwihome mark: a house inside a map pin, drawn inline so it stays crisp at any
 * density and takes its color from the text color around it.
 */
export function ZwiMark({ className }: { className?: string }) {
  const id = useId().replace(/[:]/g, "");
  const mask = `zwi-mark-${id}`;

  return (
    <svg
      viewBox="0 0 28 28"
      aria-hidden="true"
      className={className ?? "size-7 shrink-0"}
      fill="none"
    >
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="28" height="28">
          <rect width="28" height="28" fill="white" />
          <path
            d="M14 7.4 9.7 10.9v4.9h8.6v-4.9L14 7.4Z"
            fill="black"
            stroke="black"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path
        d="M14 2.4c-4.5 0-8.2 3.63-8.2 8.1 0 5.73 6.77 13.44 7.64 14.4a.78.78 0 0 0 1.12 0c.87-.96 7.64-8.67 7.64-14.4 0-4.47-3.7-8.1-8.2-8.1Z"
        fill="currentColor"
        mask={`url(#${mask})`}
      />
    </svg>
  );
}
