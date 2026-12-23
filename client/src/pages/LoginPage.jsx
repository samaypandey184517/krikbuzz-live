import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthCardShell from '../components/auth/AuthCardShell.jsx';
import FormField from '../components/auth/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateLoginForm } from '../utils/authValidators.js';

function LoginPage() {
  const { login, isAuthenticated, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (formError) setFormError('');
    if (sessionNotice) clearSessionNotice();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const errors = validateLoginForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please fix the highlighted fields before continuing.');
      return;
    }

    setFieldErrors({});
    setFormError('');
    setIsLoading(true);

    try {
      await login({
        email: formData.email,
        password: formData.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCardShell
      title="Welcome back"
      subtitle="Sign in to join live over predictions, fan chat, and Ask the Match AI."
      footerText="New to Krikbuzz Live?"
      footerLinkLabel="Create an account"
      footerLinkTo="/signup"
    >
      {sessionNotice && !formError && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-200"
        >
          {sessionNotice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField
          id="login-email"
          name="email"
          label="Email Address"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="fan@example.com"
          autoComplete="email"
          error={fieldErrors.email}
          disabled={isLoading}
        />

        <FormField
          id="login-password"
          name="password"
          label="Password"
          type="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={fieldErrors.password}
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
          <span>{isLoading ? 'Signing In...' : 'Login'}</span>
        </button>
      </form>
    </AuthCardShell>
  );
}

export default LoginPage;
