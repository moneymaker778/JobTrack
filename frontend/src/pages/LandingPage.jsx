
import { Link } from "react-router-dom";
import { Summary } from "../Summary";

function LandingPage({ user }) {
  return (
    <div className="landing-page">

      {/* Navigation */}
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon">✦</span>
          JobTrack
        </div>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-buttons">
          {user ? <Link className="signup-btn" to="/dashboard">Dashboard</Link> : (
            <>
              <Link to="/login" className="login-btn">Login</Link>
              <Link to="/signup" className="signup-btn">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-tag">
            ✨ Your career journey, organized
          </div>

          <h1>
            Your Job Search.
            <br />
            <span>Under Control.</span>
          </h1>

          <p>
            Stop losing track of opportunities.
            Manage your job applications, track interviews
            and organize your entire career journey
            from one simple dashboard.
          </p>

          <div className="hero-buttons">
            <Link to={user ? "/dashboard" : "/signup"} className="primary-btn">
              {user ? "Open Dashboard →" : "Start Tracking Free →"}
            </Link>

            <a href="#features" className="secondary-btn">
              Explore Features
            </a>
          </div>

          <div className="hero-note">
            ✓ Free to use &nbsp; ✓ Simple to manage
          </div>
        </div>

        {/* Dashboard Preview */}
        <div className="dashboard-preview">
          <div className="preview-header">
            <div>
              <span className="preview-dot"></span>
              <span className="preview-dot"></span>
              <span className="preview-dot"></span>
            </div>
            <span>Dashboard preview</span>
          </div>

          <h3>Overview</h3>
          <p className="preview-subtitle">
            Here's your job search progress
          </p>

          <Summary jobs={[]} preview />
          <div className="preview-activity">
            <h4>Recent Applications</h4>
            <p className="preview-subtitle">Your saved applications will appear on your private dashboard.</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features" id="features">
        <div className="section-heading">
          <span>WHY JOBTRACK?</span>
          <h2>Everything you need to stay organized</h2>
          <p>
            Spend less time managing spreadsheets and
            more time preparing for your next opportunity.
          </p>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">📋</div>
            <h3>Track Applications</h3>
            <p>
              Keep all your job applications organized
              in one place.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🔔</div>
            <h3>Keep Interview Notes</h3>
            <p>
              Save interview details, feedback and next steps with each application.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Analyze Progress</h3>
            <p>
              Understand your job search progress
              through useful statistics.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="about">
        <div className="logo">
          <span className="logo-icon">✦</span>
          JobTrack
        </div>
        <p>Take control of your career journey.</p>
        <small>© 2026 JobTrack. All rights reserved.</small>
      </footer>

    </div>
  );
}

export default LandingPage;
