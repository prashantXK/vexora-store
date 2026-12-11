/**
 * Footer winter scene — a long snow trail spanning the footer with a
 * decorated tree and a waving santa standing on it (reference art).
 * Rendered only inside the holiday window, so it clears with the rest
 * of the festive set after Dec 25. Pure inline SVG: no assets, no JS.
 */
export function WinterScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 170"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={className}
    >
      {/* ── Snow trail — long rolling drift across the full footer ── */}
      <path
        d="M0 130 Q60 114 130 126 Q210 140 300 128 Q380 116 460 128 Q560 142 660 129 Q760 116 860 129 Q950 140 1050 128 Q1120 120 1200 129 V170 H0 Z"
        fill="#bcd2ec"
        opacity="0.55"
      />
      <path
        d="M0 126 Q60 110 130 122 Q210 136 300 124 Q380 112 460 124 Q560 138 660 125 Q760 112 860 125 Q950 136 1050 124 Q1120 116 1200 125 V170 H0 Z"
        fill="#ffffff"
      />

      {/* ── Christmas tree ── */}
      {/* trunk */}
      <rect x="104" y="112" width="12" height="18" rx="2" fill="#6b4a2f" />
      {/* layers (bottom → top) */}
      <path d="M110 66 L170 122 Q110 134 50 122 Z" fill="#2e7d46" />
      <path d="M110 66 L140 122 L80 122 Z" fill="#276e3c" />
      <path d="M110 42 L160 96 Q110 108 60 96 Z" fill="#358c50" />
      <path d="M110 42 L132 96 L88 96 Z" fill="#2e7d46" />
      <path d="M110 22 L148 72 Q110 84 72 72 Z" fill="#3c9a5a" />
      <path d="M110 22 L126 72 L94 72 Z" fill="#358c50" />
      {/* star */}
      <path
        d="M110 6 L114.2 14.4 L123.6 15.8 L116.8 22.4 L118.4 31.8 L110 27.3 L101.6 31.8 L103.2 22.4 L96.4 15.8 L105.8 14.4 Z"
        fill="#f0b429"
      />
      {/* ornaments */}
      <circle cx="88" cy="88" r="3.6" fill="#e23b32" />
      <circle cx="130" cy="86" r="3.6" fill="#f0b429" />
      <circle cx="108" cy="104" r="3.6" fill="#4f7df9" />
      <circle cx="76" cy="110" r="3.6" fill="#e23b32" />
      <circle cx="142" cy="110" r="3.6" fill="#4f7df9" />
      <circle cx="110" cy="52" r="3.6" fill="#e23b32" />
      <circle cx="94" cy="66" r="3.6" fill="#f0b429" />
      <circle cx="126" cy="66" r="3.6" fill="#ffffff" />

      {/* ── Santa — waving with a bell, standing right of the tree ── */}
      {/* boots */}
      <rect x="238" y="120" width="18" height="14" rx="5" fill="#23262f" />
      <rect x="268" y="120" width="18" height="14" rx="5" fill="#23262f" />
      {/* raised (waving) arm — sleeve up-right with white cuff + bell */}
      <path d="M290 66 Q312 48 322 30 L334 38 Q322 60 302 74 Z" fill="#d43a2f" />
      <circle cx="329" cy="33" r="7" fill="#f6d0a8" />
      <rect x="317" y="26" width="13" height="8" rx="4" fill="#ffffff" transform="rotate(-40 323 30)" />
      <circle cx="337" cy="40" r="6.5" fill="#f0b429" />
      <circle cx="334.5" cy="37.5" r="1.6" fill="#c98d1b" />
      {/* resting arm */}
      <path d="M228 66 Q212 78 208 96 L220 100 Q226 82 238 74 Z" fill="#d43a2f" />
      <circle cx="213" cy="99" r="6.5" fill="#f6d0a8" />
      <rect x="205" y="90" width="13" height="8" rx="4" fill="#ffffff" transform="rotate(40 211 94)" />
      {/* coat */}
      <path d="M236 58 Q254 50 274 58 Q292 66 294 96 L294 122 L216 122 L216 96 Q218 66 236 58 Z" fill="#d43a2f" />
      {/* white front trim */}
      <path d="M253 56 Q255 50 257 56 L262 122 L248 122 Z" fill="#ffffff" />
      {/* belt + buckle */}
      <rect x="216" y="92" width="78" height="9" fill="#23262f" />
      <rect x="247" y="90" width="16" height="13" rx="2" fill="#f0b429" />
      <rect x="251" y="93" width="8" height="7" rx="1" fill="#23262f" />
      {/* head */}
      <circle cx="255" cy="40" r="17" fill="#f6d0a8" />
      {/* beard */}
      <ellipse cx="255" cy="52" rx="19" ry="13" fill="#ffffff" />
      {/* moustache */}
      <ellipse cx="248" cy="47" rx="6.5" ry="3.4" fill="#ffffff" transform="rotate(-10 248 47)" />
      <ellipse cx="262" cy="47" rx="6.5" ry="3.4" fill="#ffffff" transform="rotate(10 262 47)" />
      {/* eyes, nose, cheeks */}
      <circle cx="248" cy="36" r="2.2" fill="#23262f" />
      <circle cx="262" cy="36" r="2.2" fill="#23262f" />
      <circle cx="255" cy="42" r="3.4" fill="#e8a87c" />
      <circle cx="241" cy="42" r="3" fill="#ef9a8a" opacity="0.55" />
      <circle cx="269" cy="42" r="3" fill="#ef9a8a" opacity="0.55" />
      {/* hat — red cone flopping right, white trim + pompom */}
      <path d="M239 30 Q237 14 254 10 Q272 7 284 16 Q289 20 288 24 L282 26 Q274 16 260 16 Q248 16 246 30 Z" fill="#d43a2f" />
      <path d="M254 10 Q262 8 270 12 Q260 12 252 17 Z" fill="#b52d24" />
      <rect x="236" y="26" width="38" height="9" rx="4.5" fill="#ffffff" />
      <circle cx="288" cy="24" r="6" fill="#ffffff" />

      {/* a few ground sparkles */}
      <circle cx="420" cy="140" r="2.4" fill="#dbe7f7" />
      <circle cx="700" cy="146" r="2" fill="#dbe7f7" />
      <circle cx="960" cy="142" r="2.4" fill="#dbe7f7" />
    </svg>
  );
}
