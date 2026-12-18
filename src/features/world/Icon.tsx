const marks = {
  bell: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20a2 2 0 0 0 4 0M12 1v2",
  house: "M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7",
  rotateLeft: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  rotateRight: "M21 4v6h-6M21 10a9 9 0 1 0-2 8",
  branch:
    "M6 15V8m0 7c0-5 12-1 12-8M9 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  history: "M3 4v6h6M3 10a9 9 0 1 1 1.8 8M12 7v6l4 2",
  save: "M4 3h12l5 5v13H3V3zM7 3v6h9V3M7 21v-7h10v7",
  population:
    "M9 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM2 21v-2a7 5 0 0 1 14 0v2 M16 4a4 4 0 0 1 0 8 M18 14q5 1 4 7",
  food: "M3 22 17 8 M8 17Q2 17 3 10Q9 11 8 17 M12 13Q6 12 8 6Q14 7 12 13 M16 9Q12 6 16 2Q20 6 16 9 M8 17Q14 15 15 21Q8 22 8 17 M12 13Q18 11 19 17Q13 18 12 13 M16 9Q19 4 23 6Q22 11 16 9",
  treasury:
    "M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0 M3 6v12a9 3.5 0 0 0 18 0V6 M3 12a9 3.5 0 0 0 18 0",
  territory: "M2 6 9 3l6 3 7-3v15l-7 3-6-3-7 3Zm7-3v15m6-12v15",
  economy: "M2 9 12 3l10 6H2ZM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20",
  technology: "M5 3q14 0 15 16Q7 19 5 3Zm3 4 12 15M3 16h5m-5 5h9",
  happiness: "M12 21 3 12C-2 4 7 0 12 7 17 0 26 4 21 12Z",
  security: "M12 2 3 6v6q1 7 9 10 8-3 9-10V6Zm0 4v12",
  environment: "M21 3C10 3 1 6 5 17c12 5 16-4 16-14ZM3 22 15 10",
  stability: "M12 2v20m-6 0h12M3 6h18M6 6l-4 9h8L6 6Zm12 0-4 9h8l-4-9Z",
  play: "M6 3 21 12 6 21Z",
  pause: "M6 4h4v16H6zm8 0h4v16h-4z",
  step: "M5 5 15 12 5 19ZM19 5v14",
  next: "M3 5 12 12 3 19ZM12 5 21 12 12 19Z",
  plus: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  guide: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.2",
  book: "M12 6q-5-4-10-2v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  rain: "M5 14a5 5 0 0 1 1-10 7 7 0 0 1 13 4 3 3 0 0 1 0 6H5ZM7 18l-1 3m6-3-1 3m6-3-1 3",
  edit: "M4 15 17 2l5 5L9 20l-7 2Zm10-10 5 5",
  sparkle: "M12 1q1 10 10 11-9 1-10 11Q11 13 2 12 11 11 12 1ZM20 2v5m-2-2h4",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  close: "M5 5l14 14M5 19 19 5",
  fit: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  dice: "M10 2 22 10 14 22 2 14ZM10 7v.4M7 13v.4M12 12v.4m5-1v.4M14 17v.4",
};
export function Icon({ name, size = 19 }: { name: keyof typeof marks; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={name === "dice" ? 2 : 1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={name === "play" || name === "pause" ? "currentColor" : "none"}
    >
      <path d={marks[name]} />
    </svg>
  );
}
export function Butterfly() {
  return (
    <svg width="44" height="38" viewBox="0 0 52 43" fill="currentColor" aria-hidden="true">
      {[1, -1].map((dir) => (
        <g key={dir} transform={dir === 1 ? undefined : "translate(52 0) scale(-1 1)"}>
          <path d="M25 23Q20 6 1 2Q2 16 8 20L20 23 6 23Q2 39 15 36Q23 34 25 23M24 26 18 42 17 36Z" />
          <path d="M26 26Q25 9 19 6M26 30V16" stroke="currentColor" fill="none" />
          <path d="M5 7 20 20 10 18ZM10 26l10-1-8 8Z" fill="#162020" />
        </g>
      ))}
    </svg>
  );
}
