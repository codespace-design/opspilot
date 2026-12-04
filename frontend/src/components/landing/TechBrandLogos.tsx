import React from 'react';

interface BrandLogoProps {
  size?: number;
}

interface DualTechImgProps {
  size: number;
  lightSrc: string;
  darkSrc?: string;
  alt: string;
  rimDark?: boolean;
}

const DualTechImg: React.FC<DualTechImgProps> = ({
  size,
  lightSrc,
  darkSrc,
  alt,
  rimDark = false,
}) => {
  if (!darkSrc) {
    return (
      <img
        src={lightSrc}
        alt={alt}
        width={size}
        height={size}
        className={`tech-logo-img ${rimDark ? 'tech-logo-rim' : ''}`}
        style={{ width: size, height: size }}
        loading="lazy"
        draggable={false}
      />
    );
  }

  return (
    <>
      <img
        src={lightSrc}
        alt={alt}
        width={size}
        height={size}
        className="tech-logo-img tech-logo-light"
        style={{ width: size, height: size }}
        loading="lazy"
        draggable={false}
      />
      <img
        src={darkSrc}
        alt={alt}
        width={size}
        height={size}
        className="tech-logo-img tech-logo-dark"
        style={{ width: size, height: size }}
        loading="lazy"
        draggable={false}
      />
    </>
  );
};

export const LinuxLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg size={size} lightSrc="/tech/linux.svg" alt="Linux" rimDark />
);

export const ProxmoxLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg
    size={size}
    lightSrc="/tech/proxmox.svg"
    darkSrc="/tech/proxmox-dark.svg"
    alt="Proxmox VE"
  />
);

export const DockerLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg size={size} lightSrc="/tech/docker.svg" alt="Docker" />
);

export const AwsLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg
    size={size}
    lightSrc="/tech/aws-light.svg"
    darkSrc="/tech/aws-dark.svg"
    alt="AWS EC2"
  />
);

export const PrometheusLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg size={size} lightSrc="/tech/prometheus.svg" alt="Prometheus" />
);

export const AnsibleLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg
    size={size}
    lightSrc="/tech/ansible.svg"
    darkSrc="/tech/ansible-dark.svg"
    alt="Ansible"
  />
);

export const PostgresLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <DualTechImg size={size} lightSrc="/tech/postgresql.svg" alt="PostgreSQL" rimDark />
);

export const NodeExporterLogo: React.FC<BrandLogoProps> = ({ size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className="tech-logo-img tech-node-exporter"
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="9.5"
      fill="rgba(14, 165, 233, 0.16)"
      stroke="#38bdf8"
      strokeWidth="1.6"
    />
    <path
      fill="none"
      stroke="#38bdf8"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M5.5 13h3.2l2-4.5 2.6 7 2-3.5h3.2"
    />
  </svg>
);
