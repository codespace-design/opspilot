import React from 'react';

interface BrandLogoProps {
  size?: number;
}

export const LinuxLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#111827"
      d="M12 2.2c-2.3 0-3.8 1.6-3.8 4.2 0 1.4.4 2.5.4 3.4 0 1.3-2.2 3.2-2.2 5.9 0 1.9 1 3.3 2.5 4.1.6.3 1.4.4 2.1.4h2c.7 0 1.5-.1 2.1-.4 1.5-.8 2.5-2.2 2.5-4.1 0-2.7-2.2-4.6-2.2-5.9 0-.9.4-2 .4-3.4C15.8 3.8 14.3 2.2 12 2.2z"
    />
    <ellipse cx="10.2" cy="5.6" rx="1.1" ry="1.4" fill="#ffffff" />
    <ellipse cx="13.8" cy="5.6" rx="1.1" ry="1.4" fill="#ffffff" />
    <circle cx="10.4" cy="5.7" r="0.55" fill="#111827" />
    <circle cx="13.6" cy="5.7" r="0.55" fill="#111827" />
    <path fill="#f59e0b" d="M10.1 7.4c1.2.9 2.6.9 3.8 0-.4.9-1.2 1.4-1.9 1.4s-1.5-.5-1.9-1.4z" />
    <ellipse cx="12" cy="14.6" rx="3.1" ry="3.8" fill="#ffffff" />
    <ellipse cx="8.6" cy="20.2" rx="2.2" ry="1.1" fill="#f59e0b" />
    <ellipse cx="15.4" cy="20.2" rx="2.2" ry="1.1" fill="#f59e0b" />
  </svg>
);

export const ProxmoxLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#e57000"
      d="M3.2 5.2 9.4 11.4 3.2 17.6 5.9 20.2 12 14.1l6.1 6.1 2.7-2.6-6.2-6.2 6.2-6.2L18.1 2.6 12 8.7 5.9 2.6z"
    />
    <path
      fill="#374151"
      d="M7.5 12 2.8 7.3 4.7 5.4 11.3 12 4.7 18.6 2.8 16.7zm9 0 4.7-4.7-1.9-1.9L12.7 12l6.6 6.6 1.9-1.9z"
      opacity="0.72"
    />
  </svg>
);

export const DockerLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <g fill="#1d63ed">
      <rect x="4" y="9.6" width="2.7" height="2.4" rx="0.3" />
      <rect x="7.2" y="9.6" width="2.7" height="2.4" rx="0.3" />
      <rect x="10.4" y="9.6" width="2.7" height="2.4" rx="0.3" />
      <rect x="13.6" y="9.6" width="2.7" height="2.4" rx="0.3" />
      <rect x="7.2" y="6.7" width="2.7" height="2.4" rx="0.3" />
      <rect x="10.4" y="6.7" width="2.7" height="2.4" rx="0.3" />
      <rect x="13.6" y="6.7" width="2.7" height="2.4" rx="0.3" />
      <rect x="10.4" y="3.8" width="2.7" height="2.4" rx="0.3" />
      <path d="M21.8 12.1c-.6-.4-1.8-.6-2.9-.3-.2-1.2-1-2.2-1-2.2s-.9 1-.7 2.5c-.4.2-1.1.5-2 .5H2.4c-.3 2.8.8 6.4 4.2 7.8 3.9 1.6 8.8.8 11.5-2.1 1.4-1.5 2.1-3.4 2.4-4.7.8 0 1.4-.3 1.7-.7.2-.3.1-.6-.4-.8z" />
    </g>
  </svg>
);

export const AwsLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#252f3e"
      d="M6.4 13.8c-.1 0-.2 0-.3-.1l-2.7-6.2h1.3l1.7 4.2 1.6-4.2h1.1l1.6 4.2 1.7-4.2h1.2l-2.7 6.2h-1.2l-1.5-3.9-1.5 3.9c-.1.1-.2.1-.3.1z"
    />
    <path
      fill="#ff9900"
      d="M20.3 17.2c-2.4 1.8-5.9 2.7-8.9 2.7-4.2 0-8-1.5-10.8-4.1-.2-.2 0-.5.3-.3 3.1 1.8 6.9 2.9 10.9 2.9 2.7 0 5.6-.6 8.3-1.7.4-.2.7.2.2.5z"
    />
    <path
      fill="#ff9900"
      d="M21.3 16c-.3-.4-2.1-.2-2.9-.1-.2 0-.3-.2-.1-.3 1.4-1 3.7-.7 4-.4.3.4-.1 2.7-1.4 3.8-.2.2-.4.1-.3-.1.3-.8 1-2.5.7-2.9z"
    />
  </svg>
);

export const PrometheusLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#e6522c" />
    <path
      fill="#ffffff"
      d="M12 5.2c1.1 2 2.4 3.4 2.4 5.2 0 1.4-.9 2.4-2.4 2.4s-2.4-1-2.4-2.4c0-1.8 1.3-3.2 2.4-5.2zm-4.5 9.1h9v1.6h-9zm1.4 2.6h6.2c-.3 1.4-1.5 2.4-3.1 2.4s-2.8-1-3.1-2.4z"
    />
  </svg>
);

export const AnsibleLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#1a1d24" />
    <path
      fill="#ffffff"
      d="M12.3 5.6 17.5 18h-1.8l-1.5-3.7-4.5-3.4-2.2 7.1H5.8L11.2 5.6c.2-.5.9-.5 1.1 0zm-1.1 3.2-.9 2.9 3.1 2.3-2.2-5.2z"
    />
  </svg>
);

export const PostgresLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#336791"
      d="M17.2 4.6c-1.4-.9-3.1-1-4.5-.3-.5-.3-1.2-.5-1.9-.5-2.7 0-4.9 2.1-5.1 5.1-.2 2.5.7 5.5 2.4 7.3.7.7 1.4.4 1.6-.2.2-.6.4-1.7.5-2.4.7.3 1.5.4 2.3.4v4.4c0 1.2.9 2 1.9 2 1.1 0 1.8-.8 1.8-1.9 0-.8-.1-1.9-.1-3 1.8-.9 3.3-2.9 3.5-5.6.2-2.4-.7-4.2-2.4-5.3z"
    />
    <circle cx="10.2" cy="8.8" r="0.8" fill="#ffffff" />
    <circle cx="14.4" cy="8.8" r="0.8" fill="#ffffff" />
  </svg>
);

export const NodeExporterLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#0ea5e9" opacity="0.16" stroke="#0284c7" strokeWidth="1.6" />
    <path
      fill="none"
      stroke="#0284c7"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M5.5 13h3.2l2-4.5 2.6 7 2-3.5h3.2"
    />
  </svg>
);
