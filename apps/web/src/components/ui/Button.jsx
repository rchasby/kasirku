import { forwardRef } from 'react';

const BASE = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

const VARIANT = {
  primary:  'bg-brand-600 text-white hover:bg-brand-700 focus:ring-brand-500',
  secondary:'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-400',
  outline:  'border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-gray-400',
  danger:   'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  ghost:    'text-gray-600 hover:bg-gray-100 focus:ring-gray-400',
};

const SIZE = {
  sm: 'text-xs px-3 py-1.5',
  md: 'text-sm px-4 py-2',
  lg: 'text-sm px-5 py-2.5',
};

const Spinner = () => (
  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const Button = forwardRef(function Button(
  { children, variant = 'primary', size = 'md', loading = false, className = '', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={loading || props.disabled}
      className={`${BASE} ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
});

export default Button;
