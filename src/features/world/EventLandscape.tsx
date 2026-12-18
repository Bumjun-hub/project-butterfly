export function EventLandscape({ event }: { event: string }) {
  const fields = event === "harvest" || event === "drought";
  const river = event === "watershed" || event === "frontier";
  const sunset = event === "dispute" || event === "drought";
  return (
    <svg
      className="event-landscape"
      viewBox="0 0 320 100"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id="event-sky" x2="0" y2="1">
          <stop stopColor={sunset ? "#954f44" : "#387176"} />
          <stop offset=".59" stopColor={sunset ? "#ff9855" : "#fcd48a"} />
        </linearGradient>
      </defs>
      <path fill="url(#event-sky)" d="M0 0H320V100H0Z" />
      <circle cx="161" cy="44" r="23" fill="#fff1ac" />
      <path
        fill="#ffe8aa"
        opacity=".65"
        d="M65 30h80l-21-4-6 1-17-5-11 6ZM176 38h96l-29-4-12-6-19 7Z"
      />
      <path fill="#667676" d="M0 66 76 12 149 65 186 48 216 58 275 16 320 46V100H0Z" />
      <path fill="#394e54" d="M76 12 104 57 149 65ZM275 16 261 50 320 66 320 46Z" />
      <path fill="#ffe1b6" d="M251 33 275 16 292 27 275 23 271 29 267 26Z" />
      <path fill="#2e5250" d="M0 33 75 48 163 74 248 59 320 39V100H0Z" />
      <path fill={fields ? "#d39a46" : "#839759"} d="M0 85 203 61 320 69V100H0Z" />
      {river ? (
        <path fill="#89cfce" d="M161 67 251 76 147 100H70L230 77Z" />
      ) : (
        <path
          fill="#f4c77c"
          d="M50 100 203 65 103 100ZM139 100 208 65 176 100ZM202 100 213 65 233 100Z"
        />
      )}
      {fields ? (
        <g>
          <path fill="#ffe6a2" d="M202 65 206 37H218L222 65Z" />
          <path fill="#8d4024" d="M201 40 212 28 223 40ZM211 65V58H215V65Z" />
          {[35, 125, 215, 305].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle} 212 42)`}
              fill="#452e21"
              d="M211 43V16H217V36H213V43Z"
            />
          ))}
        </g>
      ) : (
        event !== "frontier" && (
          <g>
            <path fill="#ffe4a2" d="M184 65V49L195 38 206 49V65Z" />
            <path fill="#8c5736" d="M206 49H230V65H206ZM191 65V54H198V65Z" />
            <path fill="#b34629" d="M179 51 195 34H221L235 51H205L195 40Z" />
            <path stroke="#ffe590" strokeWidth="5" d="M213 54V59M223 54V59" />
          </g>
        )
      )}
      {[46, 80, 113, 255, 276, 298, 322].map((x) => (
        <path
          key={x}
          transform={`translate(${x} 83) scale(${(x % 5) * 0.2 + 0.7})`}
          fill="#122f30"
          d="M0-44 -10-19 -6-20 -15 0H15L6-20 10-19Z"
        />
      ))}
      <path fill="#102827" d="M0 51 196 100 320 54V100H0Z" />
    </svg>
  );
}
