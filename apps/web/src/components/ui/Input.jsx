import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { label, error, helper, leftIcon, rightIcon, className = '', wrapperClassName = '', ...props },
  ref
) {
  const hasError = !!error;

  return (
    <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label}
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            {leftIcon}
          </span>
        )}

        <input
          ref={ref}
          className={`
            w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-gray-900
            placeholder:text-gray-400
            transition-colors
            focus:outline-none focus:ring-2 focus:ring-offset-0
            disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
            ${leftIcon  ? 'pl-9'  : ''}
            ${rightIcon ? 'pr-9'  : ''}
            ${hasError
              ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
              : 'border-gray-300 focus:border-brand-500 focus:ring-brand-100'}
            ${className}
          `}
          {...props}
        />

        {rightIcon && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {rightIcon}
          </span>
        )}
      </div>

      {error  && <p className="text-xs text-red-600">{error}</p>}
      {!error && helper && <p className="text-xs text-gray-400">{helper}</p>}
    </div>
  );
});

export default Input;
