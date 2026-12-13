
import { Link } from "react-router-dom";

import { useAuthForm } from "../useAuthForm";

function LoginPage({ onAuth }) {
  const { submit, busy, error } = useAuthForm("login", onAuth);
  return (
    <div className="auth-page">
      <div className="auth-card">

        <Link to="/" className="auth-logo">
          <span>✦</span> JobTrack
        </Link>

        <h1>Welcome Back!</h1>

        <p className="auth-description">
          Log in to continue managing your career journey.
        </p>

        <form className="auth-form" onSubmit={submit}>

          <label htmlFor="email">Email Address</label>
          <input
            id="email" name="email" required autoComplete="email"
            type="email"
            placeholder="Enter your email"
          />

          <label htmlFor="password">Password</label>
          <input
            id="password" name="password" required autoComplete="current-password"
            type="password"
            placeholder="Enter your password"
          />

          <div className="auth-options">
            <label className="remember-label">
              <input type="checkbox" name="remember" />
              Remember me
            </label>
          </div>

          {error && <p role="alert">{error}</p>}
          <button disabled={busy} type="submit" className="auth-submit">
            {busy ? "Please wait..." : "Login to Account"}
          </button>

        </form>

        <p className="auth-switch">
          Don't have an account?
          <Link to="/signup"> Create Account</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>
    </div>
  );
}

export default LoginPage;
