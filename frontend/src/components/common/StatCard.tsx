import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  note: string;
  trend?: string;
  isAlert?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon: Icon,
  note,
  trend,
  isAlert = false,
}) => {
  return (
    <article className={`card ${isAlert ? 'card-alert' : ''}`}>
      <div className="card-head">
        <span>{label}</span>
        <Icon size={19} />
      </div>
      <strong>{value}</strong>
      <div className="card-foot">
        <small>{note}</small>
        {trend && <span className="trend">{trend}</span>}
      </div>
    </article>
  );
};
