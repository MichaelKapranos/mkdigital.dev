import React from 'react';
import { Link } from 'react-router-dom'; 
import magicMirrorImage from '../assets/magicmirror.jpg';
import gameServerImage from '../assets/ServerBox.jpg';
import piHoleImage from '../assets/PiHole.png';
import websiteImage from '../assets/WebsiteImage.png';
import walkingTableImage from '../assets/walkingtable.jpg';

const projects = [
  {
    id: 'magic-mirror',
    image: magicMirrorImage,
    title: 'Magic Mirror',
    summary: 'A touchscreen smart mirror built with a Raspberry Pi, custom wood frame, and MagicMirror² software. Displays weather, calendar, YouTube, and more with interactive dimming.'
  },
  {
    id: 'game-server',
    image: gameServerImage,
    title: 'Game Server Box',
    summary: 'A headless Ubuntu server running multiple Dockerized game servers. Built to practice Linux CLI and Docker, with port forwarding for external access and efficient resource isolation.'
  },
  {
    id: 'pi-hole',
    image: piHoleImage,
    title: 'Pi-Hole',
    summary: 'A Raspberry Pi 2W configured to route all Wi-Fi traffic through Pi-hole and an ad blocker. Includes a dashboard for real-time network stats and DNS filtering across all devices.'
  },
  {
    id: 'personalWebsite',
    image: websiteImage,
    title: 'Personal Portfolio Website',
    summary: 'This site! Built with React (.tsx), hosted on AWS Amplify, secured with ACM, and integrated with Git for CI/CD. Fully custom DNS routing via Route 53.'
  },
  {
    id: 'walking-table',
    image: walkingTableImage,
    title: 'Walking Table (In Progress)',
    summary: 'A Strandbeest-inspired robotics project using C# to control motorized legs, with plans for AI and computer vision.'
  },
];


const Projects: React.FC = () => {
  return (
    <div className="projects-container">
      <div className="page-intro">
        <p className="eyebrow"><span></span> THE THINGS I MAKE</p>
        <h1 className="projects-title">Ideas into <em>action.</em></h1>
        <p>A collection of projects, experiments, and lessons learned along the way.</p>
      </div>
      <div className="collection-heading"><span>SELECTED PROJECTS</span><span>01 — 05</span></div>
      <div className="project-grid">
      {projects.map((project, index) => (
        <article key={project.id} className="project">
          <Link to={`/projects/${project.id}`}>
            <img src={project.image} alt={project.title} loading="lazy" />
          </Link>
          <div className="project-text">
          <span className="project-number">PROJECT / 0{index + 1}</span>
          <Link to={`/projects/${project.id}`} className="project-title-link">
            <h2 className="project-title">{project.title}</h2>
          </Link>
            <p>{project.summary}</p>
            <Link className="text-link" to={`/projects/${project.id}`}>Explore project <span aria-hidden="true">↗</span></Link>
          </div>
        </article>
      ))}
      </div>
    </div>
  );
};


export default Projects;