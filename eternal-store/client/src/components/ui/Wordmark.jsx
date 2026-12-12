// Custom "Eternal" wordmark: Latin lettering, hairline rule with a small diamond (echoes the price sheets).
// Plain HTML rather than SVG text so the brand never gets clipped at small sizes.
export default function Wordmark({ className = '' }) {
  return (
    <span dir="ltr" role="img" aria-label="Eternal" className={`inline-flex flex-col items-stretch leading-none ${className}`}>
      <span className="font-sans font-bold leading-none tracking-[0.06em]">Eternal</span>
      <span className="mt-1 flex w-full items-center" aria-hidden="true">
        <span className="h-px flex-1 bg-gold" />
        <span className="mx-1.5 h-[5px] w-[5px] rotate-45 bg-gold" />
        <span className="h-px flex-1 bg-gold" />
      </span>
    </span>
  );
}
