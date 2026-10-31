import React from 'react';

export interface LogoMarkProps {
  size?: number;
  className?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({ size = 32, className = '' }) => {
  return (
    <img
      src="/self-library-logo.svg"
      width={size}
      height={size}
      role="img"
      aria-label="Self Library logo"
      className={`shrink-0 ${className}`}
      loading="eager"
      decoding="async"
      style={{ display: 'block' }}
    />
  );
};
