import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { INTERMAVEN_LOGO } from '../../imageRegistry';
import RegionSwitcher from './RegionSwitcher';
import { useAuth } from '../../App';

function Navbar({ onOpenAuth, onOpenSignIn, portal = 'music', onToast }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;
  const handleStartFree = () => (onOpenAuth ? onOpenAuth() : navigate('/auth?mode=register'));
  const handleSignIn = () => (onOpenSignIn ? onOpenSignIn() : navigate('/auth?mode=signin'));
  const [logoLoaded, setLogoLoaded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
    document.body.style.overflow = !mobileMenuOpen ? 'hidden' : '';
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    document.body.style.overflow = '';
  };

  const navLinks = [
    { to: '/tools', label: 'Tools' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/for', label: "Who it's for" },
  ];

  return (
    <>
      <nav className="landing-nav" data-testid="landing-nav">
        <div className="nav-inner">
          <Link to="/" className={`logo${logoLoaded ? ' has-image' : ''}`} data-testid="logo">
            {logoLoaded ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <img
                  src={INTERMAVEN_LOGO}
                  alt="Intermaven"
                  className="logo-image"
                  onError={() => setLogoLoaded(false)}
                />
                <span style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#00f0ff', marginTop: '-3px', alignSelf: 'flex-end' }}>beta</span>
              </div>
            ) : null}
            <span className="logo-text">INTER<span>MAVEN</span></span>
          </Link>
          
          {/* Hamburger Menu Button */}
          <button 
            className={`hamburger ${mobileMenuOpen ? 'open' : ''}`} 
            onClick={toggleMobileMenu}
            aria-label="Toggle menu"
            data-testid="hamburger"
          >
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
          </button>
          
          {/* Desktop Navigation */}
          <div className="navl desktop-nav">
            <Link 
              to="/tools" 
              className={`nl ${isActive('/tools') || isActive('/apps') ? 'on' : ''}`}
              data-testid="nav-tools"
            >
              Tools
            </Link>
            <Link 
              to="/pricing" 
              className={`nl ${isActive('/pricing') ? 'on' : ''}`}
              data-testid="nav-pricing"
            >
              Pricing
            </Link>
            <Link 
              to="/for" 
              className={`nl ${isActive('/for') || isActive('/perfect-for') ? 'on' : ''}`}
              data-testid="nav-perfect-for"
            >
              Who it&apos;s for
            </Link>
            <RegionSwitcher />
            {user ? (
              <Link to="/dashboard" className="ncta" data-testid="nav-dashboard">
                Dashboard
              </Link>
            ) : (
              <>
                <button className="ncta secondary" onClick={handleSignIn} data-testid="nav-sign-in">
                  Log in
                </button>
                <button className="ncta" onClick={handleStartFree} data-testid="nav-get-started">
                  Start free
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div 
        className={`mobile-menu-overlay ${mobileMenuOpen ? 'active' : ''}`}
        onClick={closeMobileMenu}
        data-testid="mobile-overlay"
      />

      {/* Mobile Navigation Menu */}
      <div className={`mobile-nav ${mobileMenuOpen ? 'open' : ''}`} data-testid="mobile-nav">
        <div className="navl">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`nl ${isActive(link.to) ? 'on' : ''}`}
              onClick={closeMobileMenu}
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <Link to="/dashboard" className="ncta" onClick={closeMobileMenu}>
              Dashboard
            </Link>
          ) : (
            <>
              <button className="ncta" onClick={() => { closeMobileMenu(); handleStartFree(); }}>
                Start free
              </button>
              <button className="nsign" onClick={() => { closeMobileMenu(); handleSignIn(); }}>
                Log in
              </button>
            </>
          )}
          <div style={{ marginTop: '16px' }}>
            <RegionSwitcher />
          </div>
        </div>
      </div>
    </>
  );
}

export default Navbar;