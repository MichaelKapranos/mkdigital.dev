import React, { useEffect } from 'react';
import { BrowserRouter as Router, Link, Route, Routes, useLocation } from 'react-router-dom';
import Sidebar from '../global/tsx/sidebar';
import AboutMe from './aboutMe';
import Accomplishments from './accomplishments';
import MagicMirror from '../individualProjectPages/tsx/magicMirror';
import GameServer from '../individualProjectPages/tsx/gameServer';
import WalkingTable from '../individualProjectPages/tsx/walkingTable';
import PiHole from '../individualProjectPages/tsx/piHole';
import WebsiteProject from '../individualProjectPages/tsx/personalWebsite';

import Projects from './projects';

const SiteContent: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Sidebar />
      <main id="main-content">
        {pathname.startsWith('/projects/') && (
          <div className="detail-back"><Link to="/projects">← All projects</Link></div>
        )}
        <Routes>
        <Route path="/" element={<AboutMe />} />
        <Route path="/accomplishments" element={<Accomplishments />} />
        <Route path="/projects" element={<Projects />} />        
        <Route path="/projects/magic-mirror" element={<MagicMirror />} />       
        <Route path="/projects/game-server" element={<GameServer />} />
        <Route path="/projects/pi-hole" element={<PiHole />} />
        <Route path="/projects/personalWebsite" element={<WebsiteProject />} />
        <Route path="/projects/walking-table" element={<WalkingTable />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div><strong>Michael Kapranos<span>.</span></strong><p>Building, learning, and solving problems.</p></div>
        <a href="https://www.linkedin.com/in/michael-kapranos-275a79214" target="_blank" rel="noopener noreferrer">Connect on LinkedIn ↗</a>
      </footer>
    </>
  );
};

const App: React.FC = () => <Router><SiteContent /></Router>;

export default App;