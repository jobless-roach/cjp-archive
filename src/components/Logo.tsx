/**
 * CJP Archive mark: a torn-off receipt on a red tile, with three lines of record and a stamp.
 * The same drawing is public/favicon.svg, so the browser tab matches the masthead.
 */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo-svg" width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <rect width="32" height="32" rx="6" fill="#d7261e" />
      <path d="M8 5h16v20l-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2z" fill="#f3eee3" />
      <rect x="10.5" y="8.5" width="11" height="2.2" rx=".6" fill="#14110f" />
      <rect x="10.5" y="12.6" width="8" height="1.6" rx=".6" fill="#14110f" opacity=".75" />
      <rect x="10.5" y="15.8" width="9.5" height="1.6" rx=".6" fill="#14110f" opacity=".75" />
      <circle cx="19.6" cy="21" r="2.6" fill="none" stroke="#d7261e" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="brand">
      <LogoMark />
      <span className="brand-word">
        <b>CJP</b> Archive
      </span>
    </span>
  );
}
