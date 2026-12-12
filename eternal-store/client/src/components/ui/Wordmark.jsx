// Custom "Eternal" wordmark: Latin lettering, hairline rule with a small diamond (echoes the price sheets).
export default function Wordmark({ className = '', height }) {
  return (
    <svg dir="ltr" viewBox="0 0 132 38" height={height} role="img" aria-label="Eternal" className={`w-auto ${className}`}>
      <text x="0" y="24" fontFamily="Cairo, sans-serif" fontSize="29" fontWeight="700" letterSpacing="1.5" fill="currentColor">Eternal</text>
      <line x1="1" y1="32" x2="62" y2="32" stroke="#A8863A" strokeWidth="1" />
      <rect x="66" y="29.5" width="5" height="5" transform="rotate(45 68.5 32)" fill="#A8863A" />
      <line x1="75" y1="32" x2="131" y2="32" stroke="#A8863A" strokeWidth="1" />
    </svg>
  );
}
