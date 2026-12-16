
import { Link } from "react-router-dom";

import { useAuthForm } from "../useAuthForm";

function SignupPage({ onAuth }) {
  const { submit, busy, error } = useAuthForm("register", onAuth);
  return (
    <div className="auth-page">
      <div className="auth-card">

        <Link to="/" className="auth-logo">
          <span>✦</span> JobTrack
        </Link>

        <h1>Create Account</h1>

        <p className="auth-description">
          Start organizing your job search today.
        </p>

        <form className="auth-form" onSubmit={submit}>

          <label htmlFor="name">Full Name</label>
          <input
            id="name" name="name" maxLength={100} required autoComplete="name"
            type="text"
            placeholder="Enter your full name"
          />

          <label htmlFor="email">Email Address</label>
          <input
            id="email" name="email" required autoComplete="email"
            type="email"
            placeholder="Enter your email"
          />

          <label htmlFor="password">Password</label>
          <input
            id="password" name="password" required autoComplete="new-password"
            type="password"
            minLength={10} placeholder="10+ characters with letters and numbers"
          />

          <label htmlFor="confirm">Confirm Password</label>
          <input
            id="confirm" name="confirm" required autoComplete="new-password"
            type="password"
            placeholder="Confirm your password"
          />

          {error && <p role="alert">{error}</p>}
          <button disabled={busy} type="submit" className="auth-submit">
            {busy ? "Please wait..." : "Create My Account"}
          </button>

        </form>

        <p className="auth-switch">
          Already have an account?
          <Link to="/login"> Login</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>
    </div>
  );
}

export default SignupPage;
