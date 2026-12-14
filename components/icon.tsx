import type { SVGProps } from "react";

type IconName =
  | "overview"
  | "explore"
  | "compare"
  | "about"
  | "search"
  | "chevron"
  | "arrow"
  | "trend"
  | "filter"
  | "menu"
  | "external";

const paths: Record<IconName, React.ReactNode> = {
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="4" rx="1.5" />
      <rect x="13.5" y="10.5" width="7" height="10" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  explore: (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5M10.8 7.5v6.6M7.5 10.8h6.6" />
    </>
  ),
  compare: (
    <>
      <path d="M5 20V9M12 20V4M19 20v-7" />
      <path d="M3 20h18" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  chevron: <path d="m7 10 5 5 5-5" />,
  arrow: <path d="M7 17 17 7M8 7h9v9" />,
  trend: <path d="m3 16 6-6 4 4 8-9M15 5h6v6" />,
  filter: (
    <>
      <path d="M4 7h16M7 12h10M10 17h4" />
      <circle cx="8" cy="7" r="1" />
      <circle cx="15" cy="12" r="1" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" />
    </>
  ),
};

export function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
