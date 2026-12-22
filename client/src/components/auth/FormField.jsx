import { useState } from 'react';

function FormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  disabled = false,
  allowPasswordToggle = false,
}) {
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordField = type === 'password' && allowPasswordToggle;
  const resolvedType = isPasswordField ? (showPassword ? 'text' : 'password') : type;
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          name={name}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-xl border bg-navy-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
            isPasswordField ? 'pr-16' : ''
          } ${
            error
              ? 'border-rose-500/70 focus:border-rose-400'
              : 'border-slate-700/80 focus:border-emerald-400'
          }`}
        />

        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? `Hide ${label}` : `Show ${label}`}
            aria-pressed={showPassword}
            disabled={disabled}
            className="absolute inset-y-1.5 right-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-300 transition hover:bg-navy-800 hover:text-emerald-300 disabled:opacity-50"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;
