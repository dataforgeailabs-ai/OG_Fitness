import React from 'react';
import { AccountStatus } from '../../types';

export const StatusBadge: React.FC<{ status?: AccountStatus | string }> = ({ status = 'PENDING' }) => {
  const styles: Record<string, string> = {
    ACTIVE: 'bg-[#39FF14]/15 text-[#39FF14] border-[#39FF14]/40',
    EXPIRING_SOON: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
    EXPIRED: 'bg-red-500/15 text-red-400 border-red-500/40',
    PENDING: 'bg-blue-500/15 text-blue-400 border-blue-500/40',
    REJECTED: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/40',
    SUSPENDED: 'bg-orange-500/15 text-orange-400 border-orange-500/40'
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border tracking-wide ${styles[status] || styles.PENDING}`}>
      {status.replace('_', ' ')}
    </span>
  );
};
