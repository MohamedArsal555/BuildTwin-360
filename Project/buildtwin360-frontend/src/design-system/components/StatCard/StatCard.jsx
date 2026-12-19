import React from 'react';
import { cn } from '@/design-system/utils/cn';

/** KPI tile for executive/project/site dashboards (Physical Progress %, SPI, CPI, open issues, etc). */
export function StatCard({ label, value, delta, deltaTone = 'neutral', icon, className }) {
  const deltaClass = {
    success: 'text-status-success',
    warning: 'text-status-warning',
    danger: 'text-status-danger',
    neutral: 'text-ink-500',
  }[deltaTone] || 'text-ink-500';

  const renderedIcon = React.isValidElement(icon)
    ? icon
    : typeof icon === 'function' ||
      (typeof icon === 'object' && icon !== null && (icon.$$typeof || icon.render))
    ? React.createElement(icon, { className: 'h-4 w-4 shrink-0' })
    : null;

  return (
    <div
      className={cn(
        'surface-panel p-3.5 sm:p-4 flex flex-col justify-between gap-1.5 sm:gap-2 min-w-0 overflow-hidden',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span
          className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-ink-500 truncate"
          title={typeof label === 'string' ? label : undefined}
        >
          {label}
        </span>
        {renderedIcon && <span className="text-brand-500 shrink-0">{renderedIcon}</span>}
      </div>
      <div className="flex items-baseline gap-2 min-w-0 flex-wrap">
        <span className="text-xl sm:text-2xl font-bold text-brand-900 tracking-tight truncate">
          {value}
        </span>
        {delta && (
          <span className={cn('text-xs font-medium whitespace-nowrap', deltaClass)}>
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}

export default StatCard;
