/** Static concept illustration; this does not represent a simulated world. */
export function PossibilityAtlas() {
  return (
    <figure className="atlas">
      <svg viewBox="0 0 560 500" role="img" aria-labelledby="atlas-title atlas-desc">
        <title id="atlas-title">갈라지는 역사의 개념도</title>
        <desc id="atlas-desc">
          하나의 점에서 세 갈래 길이 뻗어나가는 지도 형태의 정적인 삽화입니다.
        </desc>
        <defs>
          <pattern id="atlas-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.7" fill="#7e887b" opacity="0.3" />
          </pattern>
          <radialGradient id="atlas-glow">
            <stop offset="0" stopColor="#b9a574" stopOpacity="0.12" />
            <stop offset="1" stopColor="#b9a574" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="560" height="500" fill="url(#atlas-grid)" />
        <circle cx="280" cy="260" r="220" fill="url(#atlas-glow)" />
        <g fill="none" stroke="#667466" strokeWidth="1" opacity="0.42">
          <path d="M76 266 128 155 236 95 362 112 467 205 482 319 384 411 242 432 113 375Z" />
          <path d="M105 264 148 178 238 122 348 139 440 215 450 308 374 383 249 405 138 357Z" />
          <path d="M138 264 169 202 241 154 334 169 409 229 417 296 361 354 256 372 168 335Z" />
          <path d="M171 266 197 225 247 184 321 198 378 242 383 284 346 323 263 342 198 312Z" />
        </g>
        <g fill="none" stroke="#9eab96" strokeWidth="1" opacity="0.18">
          <circle cx="280" cy="260" r="192" strokeDasharray="3 8" />
          <path d="M280 33V455M52 260H508" />
        </g>
        <g fill="none" stroke="#c7ae78" strokeWidth="1.8">
          <path d="M280 384V294Q280 259 239 232L170 183" />
          <path d="M280 294V122" />
          <path d="M280 294Q280 259 329 231L416 181" />
        </g>
        <g fill="#181f1c" stroke="#c7ae78" strokeWidth="1.5">
          <circle cx="170" cy="183" r="6" />
          <circle cx="280" cy="122" r="6" />
          <circle cx="416" cy="181" r="6" />
          <circle cx="280" cy="384" r="5" />
        </g>
        <circle cx="280" cy="294" r="13" fill="#c7ae78" fillOpacity="0.12" />
        <circle cx="280" cy="294" r="4" fill="#d8c397" />
        <g fill="#a4ac9e" fontSize="10" fontFamily="monospace" letterSpacing="2">
          <text x="280" y="53" textAnchor="middle">
            N
          </text>
          <text x="280" y="100" textAnchor="middle">
            POSSIBILITY
          </text>
          <text x="280" y="419" textAnchor="middle">
            ONE CHOICE
          </text>
        </g>
      </svg>
      <figcaption>
        <span>FIG. 01 / 가능성의 지도</span>
        <span>세계관 개념도</span>
      </figcaption>
    </figure>
  );
}
