/**
 * Minimalist static dot-matrix and warm ember ambient backdrop.
 * Zero continuous canvas loops for optimal Core Web Vitals and reduced-motion compliance.
 */
export function CyberGridBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0A0A0C]"
      aria-hidden="true"
    >
      <div className="ilha-dot-grid absolute inset-0 opacity-75" />
      <div
        className="absolute inset-x-0 bottom-0 h-[42vh]"
        style={{
          background:
            'radial-gradient(ellipse 75% 85% at 50% 100%, rgba(201, 106, 58, 0.14) 0%, rgba(224, 138, 74, 0.05) 45%, transparent 78%)',
        }}
      />
    </div>
  );
}
