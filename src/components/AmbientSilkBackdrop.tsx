interface AmbientSilkBackdropProps {
  intensity?: 'subtle' | 'vivid';
  className?: string;
}

/**
 * Stripe-inspired soft flowing ambient mesh strictly within Bawler's warm
 * blush, rose, butter-apricot, cream, and dusty mauve palette, with a quiet
 * whisper of pale mist blended into the far corner. Zero photography.
 */
export function AmbientSilkBackdrop({
  intensity = 'subtle',
  className = '',
}: AmbientSilkBackdropProps) {
  const op = intensity === 'vivid' ? 1 : 0.62;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
      style={{ opacity: op }}
      aria-hidden="true"
    >
      {/* Warm blush & rose silk wash (top-left) */}
      <div
        className="silk-wave-a absolute -top-[18%] -left-[12%] h-[68vh] w-[68vw] rounded-full blur-[90px]"
        style={{
          background:
            'radial-gradient(circle at 38% 42%, rgba(243, 189, 202, 0.88), rgba(248, 228, 232, 0.36) 55%, rgba(253, 248, 245, 0) 78%)',
        }}
      />

      {/* Warm apricot, honey-orange & soft butter yellow glow (top-right) */}
      <div
        className="silk-wave-b absolute -top-[10%] -right-[14%] h-[66vh] w-[62vw] rounded-full blur-[95px]"
        style={{
          background:
            'radial-gradient(circle at 55% 45%, rgba(248, 205, 168, 0.72), rgba(253, 232, 198, 0.48) 48%, rgba(253, 248, 245, 0) 76%)',
        }}
      />

      {/* Dusty rose-berry ribbon sweep (lower-center) */}
      <div
        className="silk-wave-c absolute -bottom-[22%] left-[14%] h-[64vh] w-[66vw] rounded-full blur-[100px]"
        style={{
          background:
            'radial-gradient(circle at 48% 52%, rgba(214, 134, 154, 0.36), rgba(240, 196, 204, 0.38) 48%, rgba(253, 248, 245, 0) 78%)',
        }}
      />

      {/* Whisper of pale cool mist strictly blended for Stripe-like depth (bottom-right) */}
      <div
        className="silk-wave-a absolute bottom-[-16%] right-[-10%] h-[50vh] w-[46vw] rounded-full blur-[105px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(196, 214, 232, 0.28), rgba(243, 216, 224, 0.16) 52%, rgba(253, 248, 245, 0) 78%)',
        }}
      />
    </div>
  );
}
