import React from 'react';
import { Briefcase, Music } from 'lucide-react';

const Netbar = ({ portal = 'business', onPortalChange }) => {
  const portals = [
    { key: 'business', label: 'Business', Icon: Briefcase, color: '#10b981' },
    { key: 'music', label: 'Music', Icon: Music, color: '#22d3ee' },
  ];

  return (
    <div className="netbar" style={{
      background: 'transparent',
      marginTop: 0,
      paddingTop: 0,
      borderBottom: '1px solid #334155',
    }}>
      <div className="netbar-container" style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '0 32px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
          {portals.map((p) => {
            const isActive = portal === p.key;
            const Icon = p.Icon;
            return (
              <button
                key={p.key}
                onClick={() => onPortalChange && onPortalChange(p.key)}
                style={{
                  padding: '10px 20px',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#e2e8f0' : '#64748b',
                  background: isActive ? (p.key === 'business' ? '#065f46' : '#0f766e') : 'transparent',
                  border: 'none',
                  borderBottom: isActive ? '2px solid #ffffff' : '2px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.1s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  marginBottom: '-1px',
                }}
              >
                <Icon size={15} color={isActive ? p.color : '#64748b'} strokeWidth={2.2} />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Netbar;