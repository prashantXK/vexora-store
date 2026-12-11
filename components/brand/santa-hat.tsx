/**
 * Seasonal accessory for the brand mark: a small santa hat that sits on the
 * vault logo. Used ONLY on printable surfaces (the invoice) so the store
 * stays professional while the paperwork carries the holiday cheer.
 */
export function SantaHat({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Hat body — red cone flopping to the right */}
      <path
        d="M5 13C4.2 8.5 7.5 3.2 12.5 2.2c3.2-.6 5.6.8 6.6 3.1.9 2.1-.4 3.6-2 4.9-1.9 1.6-4 2.3-6.4 2.4L5 13Z"
        fill="#d43a2f"
      />
      {/* Fur trim */}
      <path
        d="M3.6 12.6c3.6 1.3 8.4 1.4 11.6.1 1.2-.5 2.6.2 2.6 1.4 0 1-.8 1.8-1.9 2.1-4.4 1.3-9.5 1.2-13-.3-1.1-.5-1.6-1.7-1-2.5.4-.6 1.1-.9 1.7-.8Z"
        fill="#fff"
      />
      {/* Pom */}
      <circle cx="20.4" cy="3.9" r="2.6" fill="#fff" />
      {/* Subtle shading */}
      <path
        d="M12.5 2.2c-1.5.3-2.9 1.1-4 2.2 2-.7 4.6-.9 6.6.3-1-.9-1.6-1.9-2.6-2.5Z"
        fill="#b52d24"
      />
    </svg>
  );
}
