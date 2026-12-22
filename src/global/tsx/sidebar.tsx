import { Link, NavLink } from 'react-router-dom';

const Sidebar = () => {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Michael Kapranos, home">
          <span className="brand-mark">mk<span>.</span></span>
          <span className="brand-name">MICHAEL KAPRANOS<br /><small>SOFTWARE & CLOUD</small></span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/" end>About</NavLink>
          <NavLink to="/projects">Projects</NavLink>
          <NavLink to="/accomplishments">Accomplishments</NavLink>
        </nav>
        <a className="header-contact" href="https://www.linkedin.com/in/michael-kapranos-275a79214" target="_blank" rel="noopener noreferrer">
          Let's connect <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
};

export default Sidebar;