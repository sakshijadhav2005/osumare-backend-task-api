import { useState } from 'react';
import { login, register } from '../api';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;
const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { label: 'One uppercase letter (A-Z)', test: (value) => /[A-Z]/.test(value) },
  { label: 'One lowercase letter (a-z)', test: (value) => /[a-z]/.test(value) },
  { label: 'One number (0-9)', test: (value) => /[0-9]/.test(value) },
  { label: 'One special character (e.g. @ # $ !)', test: (value) => /[^A-Za-z0-9]/.test(value) },
];

function checkRegister(username, password) {
  const errors = [];

  if (!USERNAME_PATTERN.test(username)) {
    errors.push('Username must be 3-30 characters: letters, numbers or _.');
  }

  const failed = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (failed.length > 0) {
    errors.push('Password does not meet all the rules below the password box.');
  }

  return errors;
}

function AuthForm({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isLogin = mode === 'login';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const name = username.trim();
    if (name === '' || password === '') {
      setError('Username and password are required.');
      return;
    }

    if (!isLogin) {
      const errors = checkRegister(name, password);
      if (errors.length > 0) {
        setError(errors.join(' '));
        return;
      }
    }

    setLoading(true);
    try {
      let result;
      if (isLogin) {
        result = await login(name, password);
      } else {
        result = await register(name, password);
      }
      onLogin({ user: result.data, token: result.token });
    } catch (err) {
      if (err.details.length > 0) {
        setError(err.details.map((detail) => detail.message).join('. '));
      } else {
        setError(err.message);
      }
    }
    setLoading(false);
  }

  function switchMode() {
    if (isLogin) {
      setMode('register');
    } else {
      setMode('login');
    }
    setError('');
    setPassword('');
    setShowPassword(false);
  }

  return (
    <section className="card" aria-labelledby="auth-title">
      <h2 id="auth-title">{isLogin ? 'Log in' : 'Create an account'}</h2>
      <p className="muted">Log in to see and manage your own tasks.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="username">Username</label>
        <input
          id="username"
          value={username}
          autoComplete="username"
          onChange={(event) => setUsername(event.target.value)}
        />

        <label htmlFor="password">Password</label>
        <div className="password-field">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            aria-describedby={isLogin ? undefined : 'password-hint'}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button
            type="button"
            className="eye-button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        {!isLogin && (
          <ul id="password-hint" className="password-rules">
            {PASSWORD_RULES.map((rule) => {
              const passed = rule.test(password);
              return (
                <li key={rule.label} className={passed ? 'passed' : ''}>
                  <span aria-hidden="true">{passed ? '✓' : '•'}</span> {rule.label}
                  <span className="visually-hidden">{passed ? ' (done)' : ' (missing)'}</span>
                </li>
              );
            })}
          </ul>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="button primary" disabled={loading}>
          {isLogin ? 'Log in' : 'Register'}
        </button>
      </form>

      <button type="button" className="link-button" onClick={switchMode}>
        {isLogin ? 'No account? Register' : 'Already have an account? Log in'}
      </button>
    </section>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <path d="M1 1l22 22" />
    </svg>
  );
}

export default AuthForm;
