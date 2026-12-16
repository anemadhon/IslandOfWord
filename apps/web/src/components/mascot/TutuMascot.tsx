'use client';

import React from 'react';

export type TutuExpression = 'happy' | 'curious' | 'encourage' | 'celebrate' | 'sleepy';

interface TutuMascotProps {
  size?: number;
  expression?: TutuExpression;
  animate?: boolean;
  className?: string;
}

export function TutuMascot({
  size = 96,
  expression = 'happy',
  animate = true,
  className = '',
}: TutuMascotProps) {
  const isCelebrate = expression === 'celebrate';
  const isSleepy = expression === 'sleepy';
  const isCurious = expression === 'curious';
  const isEncourage = expression === 'encourage';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Maskot Tutu (${expression})`}
      className={`${animate ? (isCelebrate ? 'tutu-bounce' : 'tutu-float') : ''} ${className}`}
    >
      {/* Ground shadow */}
      <ellipse cx="80" cy="146" rx="48" ry="8" fill="#0F172A" fillOpacity="0.14" />

      {/* Coral-Amber Explorer Shell */}
      <ellipse cx="80" cy="95" rx="58" ry="41" fill="#FB923C" stroke="#C2410C" strokeWidth="3" />
      <ellipse cx="80" cy="74" rx="26" ry="14" fill="#FDBA74" fillOpacity="0.85" />
      <ellipse cx="45" cy="93" rx="15" ry="13" fill="#F97316" fillOpacity="0.75" />
      <ellipse cx="115" cy="93" rx="15" ry="13" fill="#F97316" fillOpacity="0.75" />
      <ellipse cx="80" cy="104" rx="52" ry="32" stroke="#FDE68A" strokeWidth="6" />

      {/* Back feet */}
      <ellipse
        cx="52"
        cy="132"
        rx="14"
        ry="10"
        transform="rotate(-10 52 132)"
        fill="#22C55E"
        stroke="#15803D"
        strokeWidth="2.5"
      />
      <ellipse
        cx="108"
        cy="132"
        rx="14"
        ry="10"
        transform="rotate(10 108 132)"
        fill="#22C55E"
        stroke="#15803D"
        strokeWidth="2.5"
      />

      {/* Flippers */}
      <ellipse
        cx={isCelebrate ? 26 : 30}
        cy={isCelebrate ? 77 : 97}
        rx="18"
        ry="11"
        transform={`rotate(${isCelebrate ? 38 : isSleepy ? -25 : -18} ${isCelebrate ? 26 : 30} ${isCelebrate ? 77 : 97})`}
        fill="#4ADE80"
        stroke="#15803D"
        strokeWidth="2.5"
      />
      <ellipse
        cx={isCelebrate ? 134 : 130}
        cy={isCelebrate ? 77 : expression === 'happy' ? 87 : 97}
        rx="18"
        ry="11"
        transform={`rotate(${isCelebrate ? -38 : expression === 'happy' ? -30 : isSleepy ? 25 : 18} ${isCelebrate ? 134 : 130} ${isCelebrate ? 77 : expression === 'happy' ? 87 : 97})`}
        fill="#4ADE80"
        stroke="#15803D"
        strokeWidth="2.5"
      />

      {/* Belly + Backpack Straps */}
      <ellipse cx="80" cy="107" rx="36" ry="29" fill="#FEF9C3" stroke="#EAB308" strokeWidth="2" />
      <rect x="52" y="82" width="8" height="40" rx="4" transform="rotate(-8 56 102)" fill="#38BDF8" />
      <rect x="100" y="82" width="8" height="40" rx="4" transform="rotate(8 104 102)" fill="#38BDF8" />
      <circle cx="80" cy="106" r="8" fill="#FBBF24" stroke="#D97706" strokeWidth="1.5" />

      {/* Head */}
      <ellipse cx="80" cy="61" rx="44" ry="37" fill="#4ADE80" stroke="#15803D" strokeWidth="3" />
      <ellipse cx="76" cy="41" rx="22" ry="11" fill="#86EFAC" fillOpacity="0.7" />

      {/* Cheeks */}
      <ellipse cx="52" cy="71" rx="8" ry="5" fill="#FB7185" fillOpacity="0.55" />
      <ellipse cx="108" cy="71" rx="8" ry="5" fill="#FB7185" fillOpacity="0.55" />

      {/* Eyes */}
      {isCelebrate ? (
        <>
          <path d="M52 60 Q62 48 72 60" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          <path d="M88 60 Q98 48 108 60" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : isSleepy ? (
        <>
          <path d="M52 56 Q62 66 72 56" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M88 56 Q98 66 108 56" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="62" cy="57" rx="11" ry="12" fill="#1E293B" />
          <ellipse cx="98" cy="57" rx="11" ry="12" fill="#1E293B" />
          <circle cx={isCurious ? 62 : 59} cy={isCurious ? 51 : 53} r="4" fill="#FFFFFF" />
          <circle cx={isCurious ? 98 : 95} cy={isCurious ? 51 : 53} r="4" fill="#FFFFFF" />
          {!isEncourage && (
            <>
              <circle cx="66" cy="62" r="1.8" fill="#FFFFFF" />
              <circle cx="102" cy="62" r="1.8" fill="#FFFFFF" />
            </>
          )}
          {isEncourage && (
            <>
              <ellipse cx="62" cy="66" rx="12" ry="6" fill="#4ADE80" />
              <ellipse cx="98" cy="66" rx="12" ry="6" fill="#4ADE80" />
            </>
          )}
        </>
      )}

      {/* Mouth */}
      {isCelebrate ? (
        <path d="M68 70 Q80 88 92 70 Z" fill="#F43F5E" stroke="#1E293B" strokeWidth="2.5" />
      ) : isCurious ? (
        <ellipse cx="80" cy="77" rx="6" ry="5" fill="#FB7185" stroke="#1E293B" strokeWidth="2.5" />
      ) : isSleepy ? (
        <path d="M72 73 Q80 79 88 73" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M68 71 Q80 82 92 71" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      )}

      {/* Explorer Sailor Cap */}
      <g transform={`rotate(${isCurious ? 10 : isSleepy ? -8 : -4} 80 22)`}>
        <ellipse cx="81" cy="19" rx="23" ry="11" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
        <rect x="60" y="22" width="42" height="9" rx="4.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
        <circle cx="81" cy="26" r="4.5" fill="#FBBF24" stroke="#D97706" strokeWidth="1.2" />
      </g>

      {/* Expression Accents from maskot.md */}
      {isCurious && (
        <g>
          <circle cx="136" cy="28" r="14" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="2.5" />
          <text
            x="136"
            y="34"
            textAnchor="middle"
            fontSize="17"
            fontWeight="900"
            fill="#0284C7"
          >
            ?
          </text>
        </g>
      )}

      {isCelebrate && (
        <g fill="#FBBF24" stroke="#D97706" strokeWidth="1.2">
          <path d="M22 30 L25 22 L28 30 L36 33 L28 36 L25 44 L22 36 L14 33 Z" />
          <path d="M134 26 L136.5 20 L139 26 L145 28.5 L139 31 L136.5 37 L134 31 L128 28.5 Z" />
        </g>
      )}

      {isSleepy && (
        <g fill="#FEF08A" fontWeight="900">
          <text x="122" y="42" fontSize="15">
            z
          </text>
          <text x="134" y="27" fontSize="20">
            Z
          </text>
        </g>
      )}
    </svg>
  );
}
