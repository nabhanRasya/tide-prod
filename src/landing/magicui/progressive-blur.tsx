const BLUR_LAYERS = [
  {blur: 2, height: '100%'},
  {blur: 4, height: '80%'},
  {blur: 8, height: '60%'},
  {blur: 12, height: '40%'},
  {blur: 16, height: '20%'},
] as const;

export function ProgressiveBlur({className = ''}: {className?: string}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 ${className}`}>
      {BLUR_LAYERS.map(({blur, height}) => (
        <div
          key={blur}
          className="absolute inset-x-0 bottom-0"
          style={{
            height,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            maskImage: 'linear-gradient(to bottom, transparent, #000)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000)',
          }}
        />
      ))}
    </div>
  );
}