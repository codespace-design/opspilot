import React from 'react';

interface OpsPilotLogoProps {
  /** Height in pixels of the horizontal OpsPilot logo */
  size?: number;
  showText?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * Official horizontal OpsPilot brand logo (includes wordmark).
 */
export const OpsPilotLogo: React.FC<OpsPilotLogoProps> = ({
  size = 32,
  className = '',
}) => {
  return (
    <span className={`opsp-logo-lockup ${className}`}>
      <img
        src="/opspilot-logo.png"
        alt="OpsPilot"
        className="opsp-logo-img opsp-logo-wide"
        style={{ height: size, width: 'auto' }}
        draggable={false}
      />
    </span>
  );
};
