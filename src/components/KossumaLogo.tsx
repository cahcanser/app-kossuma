import React from 'react';

interface KossumaLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  iconOnly?: boolean;
  lightText?: boolean;
}

export const KossumaLogo: React.FC<KossumaLogoProps> = ({
  className = '',
  size = 'md',
  iconOnly = false,
  lightText = false,
}) => {
  // Determine dimensions based on size presets
  const sizeClasses = {
    sm: { icon: 'w-8 h-8', container: 'gap-2', textTitle: 'text-xs', textSub: 'text-[9px]' },
    md: { icon: 'w-10 h-10', container: 'gap-3', textTitle: 'text-sm font-extrabold', textSub: 'text-[10px]' },
    lg: { icon: 'w-14 h-14', container: 'gap-4', textTitle: 'text-lg font-black', textSub: 'text-xs' },
    xl: { icon: 'w-20 h-20', container: 'gap-5', textTitle: 'text-2xl font-black', textSub: 'text-sm' },
  }[size];

  return (
    <div className={`flex items-center ${sizeClasses.container} ${className}`} id="kossuma-brand-logo">
      {/* High Fidelity SVG Emblem */}
      <svg
        viewBox="0 0 200 200"
        className={`${sizeClasses.icon} shrink-0`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        id="kossuma-emblem-svg"
      >
        {/* Four corner circles (diagonal accents) */}
        {/* Top-Left: Dark Violet */}
        <circle cx="30" cy="30" r="14" fill="#8c4f96" />
        {/* Bottom-Right: Dark Violet */}
        <circle cx="170" cy="170" r="14" fill="#8c4f96" />
        {/* Top-Right: Light Violet */}
        <circle cx="170" cy="30" r="14" fill="#c393d8" />
        {/* Bottom-Left: Light Violet */}
        <circle cx="30" cy="170" r="14" fill="#c393d8" />

        {/* Dynamic Green curved arches wrapping the center */}
        {/* Top Arch */}
        <path
          d="M 100,55 C 75,55 58,35 55,15 C 70,35 85,42 100,42 C 115,42 130,35 145,15 C 142,35 125,55 100,55 Z"
          fill="#059669"
        />
        {/* Top Underlayer (Dark Green) */}
        <path
          d="M 100,42 C 85,42 75,48 68,58 C 78,54 88,52 100,52 C 112,52 122,54 132,58 C 125,48 115,42 100,42 Z"
          fill="#047857"
        />

        {/* Bottom Arch */}
        <path
          d="M 100,145 C 75,145 58,165 55,185 C 70,165 85,158 100,158 C 115,158 130,165 145,185 C 142,165 125,145 100,145 Z"
          fill="#059669"
        />
        {/* Bottom Underlayer (Dark Green) */}
        <path
          d="M 100,158 C 85,158 75,152 68,142 C 78,146 88,148 100,148 C 112,148 122,146 132,142 C 125,152 115,158 100,158 Z"
          fill="#047857"
        />

        {/* Left Arch */}
        <path
          d="M 55,100 C 55,75 35,58 15,55 C 35,70 42,85 42,100 C 42,115 35,130 15,145 C 35,142 55,125 55,100 Z"
          fill="#059669"
        />
        {/* Left Underlayer (Dark Green) */}
        <path
          d="M 42,100 C 42,85 48,75 58,68 C 54,78 52,88 52,100 C 52,112 54,122 58,132 C 48,125 42,115 42,100 Z"
          fill="#047857"
        />

        {/* Right Arch */}
        <path
          d="M 145,100 C 145,75 165,58 185,55 C 165,70 158,85 158,100 C 158,115 165,130 185,145 C 165,142 145,125 145,100 Z"
          fill="#059669"
        />
        {/* Right Underlayer (Dark Green) */}
        <path
          d="M 158,100 C 158,85 152,75 142,68 C 146,78 148,88 148,100 C 148,112 146,122 142,132 C 152,125 158,115 158,100 Z"
          fill="#047857"
        />

        {/* Central Square/Diamond Layer */}
        <rect
          x="65"
          y="65"
          width="70"
          height="70"
          rx="12"
          transform="rotate(45 100 100)"
          fill="#8c4f96"
        />

        {/* Pristine Stylized letter "K" in the absolute center */}
        <path
          d="M 82 72 H 93 V 128 H 82 Z"
          fill="white"
        />
        <path
          d="M 93 99 L 114.5 72 H 128.5 L 105 101 L 129.5 128 H 115.5 L 93 103 Z"
          fill="white"
        />
      </svg>

      {/* Branded Typography */}
      {!iconOnly && (
        <div className="flex flex-col justify-center leading-none select-none">
          <span
            className={`${sizeClasses.textTitle} tracking-tight font-display font-extrabold ${
              lightText ? 'text-white' : 'text-[#8c4f96]'
            }`}
          >
            KOPERASI KOSSUMA
          </span>
          <span
            className={`${sizeClasses.textSub} tracking-widest font-sans font-black ${
              lightText ? 'text-emerald-300' : 'text-[#059669]'
            }`}
          >
            PEKALONGAN
          </span>
        </div>
      )}
    </div>
  );
};
