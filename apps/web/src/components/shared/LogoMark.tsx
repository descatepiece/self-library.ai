import React from 'react';

export interface LogoMarkProps {
  size?: number;
  className?: string;
  /** When provided, double-clicking the logo refreshes the page. */
  onDoubleClick?: () => void;
}

export const LogoMark: React.FC<LogoMarkProps> = ({ size = 32, className = '', onDoubleClick }) => {
  return (
    <img
      src="/logobur.svg"
      width={size}
      height={size}
      role="img"
      aria-label="Self Library logo"
      className={`shrink-0 ${className}`}
      loading="eager"
      decoding="async"
      style={{ display: 'block', cursor: onDoubleClick ? 'pointer' : 'default' }}
      title={onDoubleClick ? 'Double-click to refresh' : undefined}
      onDoubleClick={onDoubleClick}
    />
  );
};
