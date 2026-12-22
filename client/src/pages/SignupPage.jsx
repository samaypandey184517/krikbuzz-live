import { useEffect, useRef, useState } from 'react';
import AuthCardShell from '../components/auth/AuthCardShell.jsx';
import FormField from '../components/auth/FormField.jsx';
import { MIN_PASSWORD_LENGTH, validateSignupForm } from '../utils/authValidators.js';

function SignupPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [demoNotice, setDemoNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (name === 'password' && fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
    }
    if (formError) setFormError('');
    if (demoNotice) setDemoNotice('');
  }

  function runMockSignup(simulateFailure = false) {
    const errors = validateSignupForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please review the highlighted fields before creating an account.');
      setDemoNotice('');
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);

    setFieldErrors({});
    setFormError('');
    setDemoNotice('');
    setIsLoading(true);

    // Simulated submission only — Phase 3 replaces this with: await api.post('/auth/register', payload)
    timerRef.current = setTimeout(() => {
      setIsLoading(false);

      if (simulateFailure) {
        setFormError('Simulated error state: Unable to reach signup service right now.');
        return;
      }

      setDemoNotice(
        `Demo validation passed for ${formData.name.trim()}. Real account creation connects in Phase 3.`
      );
    }, 500);
  }

  function handleSubmit(event) {
    event.preventDefault();
    runMockSignup(false);
  }

  return (
    <AuthCardShell
      title="Create your fan account"
      subtitle="Join Krikbuzz Live to track predictions, climb the leaderboard, and chat live."
      footerText="Already have an account?"
      footerLinkLabel="Sign in"
      footerLinkTo="/login"
    >
      <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
        UI Preview Mode: Form validation runs locally. Real signup &amp; bcrypt hashing connect in
        Phase 3.
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField
          id="signup-name"
          name="name"
          label="Full Name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          placeholder="Rahul Sharma"
          autoComplete="name"
          error={fieldErrors.name}
          disabled={isLoading}
        />

        <FormField
          id="signup-email"
          name="email"
          label="Email Address"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="rahul@example.com"
          autoComplete="email"
          error={fieldErrors.email}
          disabled={isLoading}
        />

        <FormField
          id="signup-password"
          name="password"
          label="Password"
          type="password"
          value={formData.password}
          onChange={handleChange}
          placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="new-password"
          error={fieldErrors.password}
          disabled={isLoading}
          allowPasswordToggle
        />

        <FormField
          id="signup-confirm-password"
          name="confirmPassword"
          label="Confirm Password"
          type="password"
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          disabled={isLoading}
          allowPasswordToggle
        />

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
          >
            {formError}
          </div>
        )}

        {demoNotice && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
          >
            {demoNotice}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-navy-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          {isLoading && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-navy-950 border-t-transparent"
              aria-hidden="true"
            />
          )}
          <span>{isLoading ? 'Validating Demo Form...' : 'Create Account'}</span>
        </button>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => runMockSignup(true)}
            className="text-[11px] font-medium text-slate-400 transition hover:text-rose-300 disabled:opacity-50"
          >
            Preview error state
          </button>
        </div>
      </form>
    </AuthCardShell>
  );
}

export default SignupPage;
