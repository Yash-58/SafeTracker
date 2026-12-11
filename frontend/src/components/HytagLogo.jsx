import React from 'react';

export default function HytagLogo({ darkText = true, size = 'md' }) {
  const iconSize = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const textSize = size === 'sm' ? 'text-lg' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-full bg-[#061408] border-2 border-[#28C728] flex items-center justify-center shadow-sm`}
      >
        <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
          <path
            d="M8 10V26M15 10V26M8 18H15"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M19 10L23.5 18.5V26M28 10L23.5 18.5"
            stroke="#28C728"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className={`${textSize} font-extrabold tracking-tight leading-none`}>
        <span className={darkText ? 'text-[#091809]' : 'text-white'}>HY</span>
        <span className="text-[#1EC41E]">TAG</span>
      </span>
    </div>
  );
}
