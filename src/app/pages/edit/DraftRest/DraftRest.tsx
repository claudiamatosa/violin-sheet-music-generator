/** One rest, drawn around the middle line. A unit is the distance between two staff lines. */
export function DraftRest({ length }: { length: number }) {
  const hasDot = length % 3 === 0;
  const value = hasDot ? (length * 2) / 3 : length;
  return (
    <g data-shape={`rest-${length}`}>
      {/* A whole rest hangs from the line above; a half rest sits on the middle line. */}
      {value >= 8 && (
        <rect x={-0.65} y={value === 16 ? -1 : -0.5} width={1.3} height={0.5} fill="currentColor" stroke="none" />
      )}
      {value === 4 && (
        <path
          d="M8 3L12.5 8L9.5 11L13 15C10.5 14 8 14.8 10.5 17.5"
          transform="translate(-2.1 -2.05) scale(0.2)"
          strokeWidth={1.5}
        />
      )}
      {value === 2 && (
        <>
          <circle cx={-0.35} cy={-0.6} r={0.25} fill="currentColor" stroke="none" />
          <path d="M-0.4 -0.45C-0.1 -0.2 0.3 -0.4 0.5 -0.8L0 1" strokeWidth={0.16} />
        </>
      )}
      {value === 1 && (
        <>
          <circle cx={-0.35} cy={-0.6} r={0.25} fill="currentColor" stroke="none" />
          <circle cx={-0.6} cy={0.4} r={0.25} fill="currentColor" stroke="none" />
          <path
            d="M-0.4 -0.45C-0.1 -0.2 0.4 -0.4 0.6 -0.8L-0.2 2M-0.65 0.55C-0.4 0.8 0 0.6 0.25 0.3"
            strokeWidth={0.16}
          />
        </>
      )}
      {hasDot && <circle cx={1.15} cy={-0.5} r={0.2} fill="currentColor" stroke="none" />}
    </g>
  );
}
