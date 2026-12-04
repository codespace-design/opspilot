import React from 'react';

interface OpsPilotLogoProps {
  /** Height in pixels of the horizontal OpsPilot logo */
  size?: number;
  showText?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * Official OpsPilot geometric emblem logo (dark facets on light mode, glowing white on dark mode).
 */
export const OpsPilotLogo: React.FC<OpsPilotLogoProps> = ({
  size = 36,
  className = '',
}) => {
  return (
    <span className={`opsp-logo-lockup ${className}`}>
      <img
        src="/opspilot-logo.png?v=3"
        alt="OpsPilot"
        className="opsp-logo-img"
        style={{ height: size, width: 'auto' }}
        draggable={false}
      />
    </span>
  );
};
