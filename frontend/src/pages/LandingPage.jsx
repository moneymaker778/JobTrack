
import { Link } from "react-router-dom";
import React from "react";

function LandingPage() {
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
          <Link to="/login" className="login-btn">
            Login
          </Link>

          <Link to="/signup" className="signup-btn">
            Get Started
          </Link>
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
            <Link to="/signup" className="primary-btn">
              Start Tracking Free →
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
            <span>JobTrack Dashboard</span>
          </div>

          <h3>Overview</h3>
          <p className="preview-subtitle">
            Here's your job search progress
          </p>

          <div className="stats-grid">
            <div className="stat-card">
              <span>Total Applications</span>
              <h2>24</h2>
              <small>All applications</small>
            </div>

            <div className="stat-card">
              <span>Interviews</span>
              <h2>08</h2>
              <small>Interview stages</small>
            </div>

            <div className="stat-card">
              <span>Offers</span>
              <h2>03</h2>
              <small>Congratulations!</small>
            </div>

            <div className="stat-card">
              <span>In Progress</span>
              <h2>13</h2>
              <small>Active applications</small>
            </div>
          </div>

          <div className="preview-activity">
            <h4>Recent Applications</h4>

            <div className="activity-row">
              <span>Google</span>
              <span className="status interview">Interview</span>
            </div>

            <div className="activity-row">
              <span>Microsoft</span>
              <span className="status applied">Applied</span>
            </div>

            <div className="activity-row">
              <span>Amazon</span>
              <span className="status offer">Offer</span>
            </div>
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
            <h3>Never Miss Updates</h3>
            <p>
              Keep track of upcoming interviews,
              assessments and deadlines.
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
