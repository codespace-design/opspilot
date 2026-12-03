import React from 'react';

interface OpsPilotLogoProps {
  /** Pixel size of the square emblem */
  size?: number;
  /** Whether to display "OpsPilot" wordmark underneath the emblem */
  showText?: boolean;
  /** Enables blinking container server lights & gear pulse (used during AI thinking/streaming) */
  animated?: boolean;
  className?: string;
}

/**
 * Official OpsPilot Falcon-Container emblem.
 * Places the theme-aware "OpsPilot" wordmark underneath the graphic and animates
 * blinking server-container telemetry LEDs + gear aura when `animated` is true.
 */
export const OpsPilotLogo: React.FC<OpsPilotLogoProps> = ({
  size = 38,
  showText = true,
  animated = false,
  className = '',
}) => {
  return (
    <span className={`opsp-logo-lockup ${animated ? 'is-animating' : ''} ${className}`}>
      <span className="opsp-logo-emblem" style={{ width: size, height: size }}>
        <img
          src="/opspilot-logo.png"
          alt="OpsPilot"
          className="opsp-logo-img"
          draggable={false}
        />

        {animated && (
          <svg
            className="opsp-logo-leds"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            {/* Falcon Eye Intelligence Pulse */}
            <polygon
              points="55,25 63,27 59,30"
              className="logo-eye-pulse"
            />

            {/* Top Container Server Rack Vent LEDs */}
            <g className="logo-rack logo-rack-1">
              <rect x="47.2" y="49.2" width="1.4" height="5.2" rx="0.6" />
              <rect x="49.8" y="49.4" width="1.4" height="5.2" rx="0.6" />
              <rect x="52.4" y="49.6" width="1.4" height="5.2" rx="0.6" />
              <rect x="55.0" y="49.8" width="1.4" height="5.2" rx="0.6" />
            </g>

            {/* Middle Container Server Rack Vent LEDs */}
            <g className="logo-rack logo-rack-2">
              <rect x="35.6" y="59.4" width="1.4" height="5.4" rx="0.6" />
              <rect x="38.2" y="59.6" width="1.4" height="5.4" rx="0.6" />
              <rect x="40.8" y="59.8" width="1.4" height="5.4" rx="0.6" />
              <rect x="43.4" y="60.0" width="1.4" height="5.4" rx="0.6" />
            </g>

            {/* Bottom Container Server Rack Vent LEDs */}
            <g className="logo-rack logo-rack-3">
              <rect x="29.0" y="70.8" width="1.4" height="5.4" rx="0.6" />
              <rect x="31.6" y="71.0" width="1.4" height="5.4" rx="0.6" />
              <rect x="34.2" y="71.2" width="1.4" height="5.4" rx="0.6" />
              <rect x="36.8" y="71.4" width="1.4" height="5.4" rx="0.6" />
            </g>

            {/* Automation Gear Activity Pulse */}
            <circle cx="62" cy="74" r="9.5" className="logo-gear-ring" />
          </svg>
        )}
      </span>

      {showText && <span className="opsp-logo-wordmark">OpsPilot</span>}
    </span>
  );
};
