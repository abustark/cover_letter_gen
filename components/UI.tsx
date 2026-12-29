import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent';
type Size = 'sm' | 'md' | 'lg';

const baseBtn =
  'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 focus-ring disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

const variantCls: Record<Variant, string> = {
  primary:
    'bg-stone-900 hover:bg-stone-800 text-stone-50 dark:bg-stone-100 dark:hover:bg-white dark:text-stone-950 shadow-sm border border-black/5 dark:border-white/20 font-semibold',
  secondary:
    'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 border border-stone-200/90 dark:border-stone-800/90 hover:bg-stone-100/70 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 shadow-xs',
  ghost:
    'bg-transparent text-stone-600 dark:text-stone-400 hover:bg-stone-100/70 dark:hover:bg-stone-800/70 hover:text-stone-900 dark:hover:text-stone-100',
  accent:
    'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100/80 dark:hover:bg-amber-800/40',
};

const sizeCls: Record<Size, string> = {
  sm: 'text-xs px-3 py-1.5',
  md: 'text-sm px-4 py-2.5',
  lg: 'text-base px-6 py-3.5',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  iconTrailing?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  iconTrailing,
  ...props
}) => (
  <button className={`${baseBtn} ${variantCls[variant]} ${sizeCls[size]} ${className}`} {...props}>
    <span>{children}</span>
    {iconTrailing && (
      <span className="w-6 h-6 rounded-lg bg-black/10 dark:bg-white/15 flex items-center justify-center -mr-1">
        {iconTrailing}
      </span>
    )}
  </button>
);

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  className = '',
  children,
  ...props
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`inline-flex items-center justify-center rounded-xl p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-gray-100 transition-all duration-150 active:scale-90 focus-ring ${className}`}
    {...props}
  >
    {children}
  </button>
);

interface SectionTitleProps {
  children: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({ children, hint, className = '' }) => (
  <div className={`flex items-baseline justify-between gap-4 ${className}`}>
    <h2 className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-100 flex items-center gap-2">
      <span className="w-1.5 h-1.5 rounded-full bg-accent-500" />
      {children}
    </h2>
    {hint && (
      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-medium">
        {hint}
      </span>
    )}
  </div>
);

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const Field: React.FC<FieldProps> = ({ label, htmlFor, hint, children, className = '' }) => (
  <div className={`space-y-1.5 ${className}`}>
    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3">
      <label htmlFor={htmlFor} className="text-xs font-semibold text-gray-700 dark:text-gray-300">
        {label}
      </label>
      {hint && (
        <span className="text-[11px] leading-snug text-gray-400 dark:text-gray-500">
          {hint}
        </span>
      )}
    </div>
    {children}
  </div>
);

interface SlidingIndicatorStyle {
  left: number;
  top: number;
  width: number;
  height: number;
  ready: boolean;
}

/**
 * Measures the active tab/segment button and returns GPU-composited coordinates
 * so a single sliding pill glides smoothly across options (including variable
 * widths and 2×2 mobile grids).
 */
export function useSlidingIndicator(activeKey: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [style, setStyle] = useState<SlidingIndicatorStyle>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const registerItem = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) itemRefs.current.set(key, el);
      else itemRefs.current.delete(key);
    },
    []
  );

  const measure = useCallback(() => {
    const activeEl = itemRefs.current.get(activeKey);
    const container = containerRef.current;
    if (!activeEl || !container) return;
    setStyle({
      left: activeEl.offsetLeft,
      top: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
      ready: true,
    });
  }, [activeKey]);

  useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container) return;
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    ro?.observe(container);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  return { containerRef, registerItem, indicator: style };
}

interface SegmentedProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  formatLabel?: (value: T) => string;
  disabled?: boolean;
  className?: string;
  gridOnMobile?: boolean;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  formatLabel,
  disabled,
  className = '',
  gridOnMobile = true,
}: SegmentedProps<T>) {
  const { containerRef, registerItem, indicator } = useSlidingIndicator(value);
  const isFour = options.length === 4;
  const isTwo = options.length === 2;
  const isThree = options.length === 3;

  const layoutClass = gridOnMobile
    ? isFour
      ? 'grid grid-cols-2 sm:flex sm:flex-nowrap w-full sm:w-auto'
      : isThree
      ? 'grid grid-cols-3 sm:inline-flex w-full sm:w-auto'
      : isTwo
      ? 'grid grid-cols-2 sm:inline-flex w-full sm:w-auto'
      : 'flex flex-wrap sm:flex-nowrap w-full sm:w-auto'
    : 'inline-flex items-center flex-nowrap overflow-x-auto no-scrollbar';

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`relative rounded-xl bg-stone-100/90 dark:bg-stone-800/90 p-1 border border-stone-200/80 dark:border-stone-700/80 gap-1 shadow-inner ${layoutClass} ${className}`}
    >
      <span
        aria-hidden="true"
        style={{
          transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
          width: `${indicator.width}px`,
          height: `${indicator.height}px`,
          opacity: indicator.ready ? 1 : 0,
        }}
        className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-white dark:bg-stone-900 shadow-xs ring-1 ring-black/5 dark:ring-white/10 will-change-transform motion-reduce:transition-none ${
          indicator.ready
            ? 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.32,1.12,0.4,1)]'
            : ''
        }`}
      />
      {options.map((opt) => {
        const active = opt === value;
        return (
          <button
            key={opt}
            ref={registerItem(opt)}
            role="tab"
            type="button"
            aria-selected={active}
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={`relative z-10 rounded-lg px-3 py-1.5 text-xs tracking-wide transition-colors duration-200 focus-ring disabled:cursor-not-allowed select-none text-center whitespace-nowrap flex items-center justify-center cursor-pointer
              ${
                active
                  ? 'text-stone-950 dark:text-stone-50 font-bold'
                  : 'text-stone-500 dark:text-stone-400 font-semibold hover:text-stone-800 dark:hover:text-stone-200'
              }`}
          >
            {formatLabel ? formatLabel(opt) : opt}
          </button>
        );
      })}
    </div>
  );
}
