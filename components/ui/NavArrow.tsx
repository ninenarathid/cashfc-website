/** Match the gallery chevrons. A shaft distinguishes links from step controls. */
export default function NavArrow({
  back = false, stem = false, size = 22, className = "",
}: {
  back?: boolean; stem?: boolean; size?: number; className?: string;
}) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24"
         fill="none" stroke="currentColor" strokeWidth={stem ? 2.2 : 2.5}
         strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path transform={back ? "rotate(180 12 12)" : undefined}
            d={stem ? "M4 12h16m-7-7 7 7-7 7" : "M8.5 5l7 7-7 7"} />
    </svg>
  );
}
