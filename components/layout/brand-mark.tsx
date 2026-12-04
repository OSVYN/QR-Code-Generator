/** QR Studio mark: three finder patterns and a single data module, drawn as a print proof. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="1.5" y="1.5" width="8" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="4.5" y="4.5" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="14.5" y="1.5" width="8" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="17.5" y="4.5" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="1.5" y="14.5" width="8" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="4.5" y="17.5" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="14" y="14" width="4" height="4" rx="1" className="fill-primary" />
      <rect x="19" y="19" width="3.5" height="3.5" rx="1" className="fill-primary" />
    </svg>
  );
}
