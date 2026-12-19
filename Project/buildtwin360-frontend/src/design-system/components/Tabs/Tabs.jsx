import React, { useState } from 'react';
import { cn } from '@/design-system/utils/cn';

/**
 * Responsive, touch-scrollable, accessible tabs component.
 */
export function Tabs({ items = [], defaultKey, className, tabListClassName, contentClassName }) {
  const [active, setActive] = useState(defaultKey ?? items[0]?.key);
  const activeItem = items.find((i) => i.key === active);

  return (
    <div className={cn('w-full min-w-0', className)}>
      <div
        role="tablist"
        aria-orientation="horizontal"
        className={cn(
          'flex gap-1 border-b border-surface-border overflow-x-auto scrollbar-hidden whitespace-nowrap -mx-1 px-1 sm:mx-0 sm:px-0 scroll-smooth',
          tabListClassName
        )}
      >
        {items.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActive(item.key)}
              className={cn(
                'shrink-0 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium border-b-2 -mb-px transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 rounded-t-md cursor-pointer select-none',
                isActive
                  ? 'border-brand-600 text-brand-700 font-semibold'
                  : 'border-transparent text-ink-500 hover:text-ink-900 hover:border-surface-border'
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className={cn('pt-4 min-w-0', contentClassName)}>
        {activeItem?.content}
      </div>
    </div>
  );
}

export default Tabs;
