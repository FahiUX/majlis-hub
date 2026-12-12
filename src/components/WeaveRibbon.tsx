/** WEEV signature weave: the thread that runs through the app (Round 4).
 *  WeaveRibbon = one segment per vendor category; confirmed ones are woven gold + pink thread.
 *  ThreadTie  = two threads meet and knot when a booking locks its date.
 *  Both are reduced-motion safe: the global rule in index.css drops the animation and the
 *  resting style is already the final frame. */

/** Round 6 (user review: the striped weave read as noise): one smooth track, gold-to-pink fill,
 *  a soft glow on the leading edge, and a small dot per vendor so the count still reads. */
export function WeaveRibbon({ done, total, onDark }: { done: number; total: number; onDark?: boolean }) {
  if (total <= 0) return null;
  const pct = Math.min(100, (done / total) * 100);
  return (
    <div role="progressbar" aria-label="Vendors confirmed" aria-valuetext={`${done} of ${total}`} aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}
      className="w-full flex flex-col gap-1.5">
      <div className="relative w-full h-2 rounded-full" style={{ background: onDark ? 'rgba(255,255,255,.16)' : 'var(--color-sunk)' }}>
        {done > 0 && (
          <span className="absolute inset-y-0 left-0 rounded-full origin-left"
            style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--color-emas), var(--color-pink))',
              boxShadow: '0 0 10px rgba(219,97,155,.45)', animation: 'grow .7s cubic-bezier(.2,.8,.2,1) backwards' }} />
        )}
      </div>
      <div className="w-full flex flex-row justify-between px-px" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className="w-1.5 h-1.5 shrink-0 rounded-full"
            style={{ background: i < done ? 'var(--color-emas)' : onDark ? 'rgba(255,255,255,.22)' : 'var(--color-line2)' }} />
        ))}
      </div>
    </div>
  );
}

export function ThreadTie({ className }: { className?: string }) {
  const draw = (delay: number) => ({ strokeDasharray: 1, strokeDashoffset: 0, animation: `draw .7s cubic-bezier(.3,.7,.2,1) ${delay}ms backwards` });
  return (
    <svg viewBox="0 0 200 56" className={className ?? 'w-[200px] h-14'} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
      {/* pink thread from the left, gold from the right; they meet and tie a bow */}
      <path pathLength={1} d="M6 42 C 50 42, 72 30, 100 30" stroke="var(--color-pink)" style={draw(0)} />
      <path pathLength={1} d="M194 42 C 150 42, 128 30, 100 30" stroke="var(--color-emas)" style={draw(120)} />
      <path pathLength={1} d="M100 30 C 86 8, 70 18, 80 28 C 86 33, 94 32, 100 30" stroke="var(--color-pink)" strokeWidth="3.5" style={draw(750)} />
      <path pathLength={1} d="M100 30 C 114 8, 130 18, 120 28 C 114 33, 106 32, 100 30" stroke="var(--color-emas)" strokeWidth="3.5" style={draw(850)} />
      <circle cx="100" cy="30" r="4.5" fill="var(--color-hijau)" stroke="none" style={{ transformOrigin: '100px 30px', animation: 'knot .45s cubic-bezier(.3,1.6,.5,1) 1250ms backwards' }} />
    </svg>
  );
}
