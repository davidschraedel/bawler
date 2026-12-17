import type { IntensityLevel } from '../types/bawler.ts';

interface TeardropScaleProps {
  level: IntensityLevel;
  active?: boolean;
}

/**
 * Custom blush/berry teardrop silhouette scale (zero blue, organic editorial strokes).
 */
export function TeardropScale({ level, active = false }: TeardropScaleProps) {
  const fill = active ? '#FFFDFB' : '#B5546C';
  const mutedFill = active ? 'rgba(255,253,251,0.35)' : '#EBD9D6';

  return (
    <span className="inline-flex items-end gap-1" aria-hidden="true">
      {[1, 2, 3, 4].map((idx) => {
        const filled = idx <= level;
        const size = 10 + idx * 2;
        return (
          <svg
            key={idx}
            width={size}
            height={size + 2}
            viewBox="0 0 14 18"
            fill="none"
            className="transition-transform duration-150"
          >
            <path
              d="M7 1.2C7 1.2 1.8 7.5 1.8 11.4C1.8 14.3 4.1 16.6 7 16.6C9.9 16.6 12.2 14.3 12.2 11.4C12.2 7.5 7 1.2 7 1.2Z"
              fill={filled ? fill : mutedFill}
            />
          </svg>
        );
      })}
    </span>
  );
}

export function BrandDropIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5C12 2.5 5 10.6 5 15.2C5 19.1 8.1 22 12 22C15.9 22 19 19.1 19 15.2C19 10.6 12 2.5 12 2.5Z"
        fill="#F3C7CF"
        stroke="#B5546C"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9.4 14.6C9.4 16.5 10.6 18 12.3 18.4"
        stroke="#B5546C"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
