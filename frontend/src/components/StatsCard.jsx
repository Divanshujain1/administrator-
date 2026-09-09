import React from 'react';

export const StatsCard = ({ title, value, icon: Icon, color = 'blue', subtitle }) => {
  return (
    <div className="glass-panel stat-card card-hover">
      <div>
        <div className="stat-label">{title}</div>
        <div className="stat-val">{value}</div>
        {subtitle && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {subtitle}
          </div>
        )}
      </div>
      <div className={`stat-icon ${color}`}>
        {Icon && <Icon size={26} />}
      </div>
    </div>
  );
};
