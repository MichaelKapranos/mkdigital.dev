
import React from 'react';
import { Link } from 'react-router-dom';
import Certifications from '../global/tsx/certifications';

const AboutMe: React.FC = () => {
  return (
    <div className="aboutMe-container">
      <section className="hero">
        <p className="eyebrow"><span></span> PERSONAL PORTFOLIO</p>
        <h1 className="aboutMe-title">Michael <em>Kapranos.</em></h1>
        <p className="hero-role">DevOps Engineer</p>
        <p className="hero-intro">I bring software development and cloud engineering together to build reliable infrastructure, automate delivery, and help teams ship with confidence.</p>
        <div className="expertise">
          <span className="expertise-label">CORE TECHNOLOGIES</span>
          <ul aria-label="Core technologies">
            <li>AWS</li>
            <li>Python & Bash</li>
            <li>Ansible</li>
            <li>GitLab CI/CD</li>
            <li>Docker</li>
          </ul>
        </div>
      </section>
      <div className="section-heading"><h2>About me<span>.</span></h2></div>
      <div className="aboutMe-content">
        <p>
          I'm a DevOps Engineer with a background in software development and cloud engineering. I enjoy solving problems through automation, building reliable infrastructure, and giving development teams the tools and confidence to deliver software safely.
        </p>

        <p>
          My day-to-day toolkit includes <strong>Python and Bash</strong> for scripting, <strong>Ansible</strong> for configuration management, and <strong>GitLab CI/CD</strong> for automated delivery. I work with <strong>Docker and AWS</strong>, including infrastructure as code using the CDK. I also work with PHP and JavaScript when supporting application teams, and have experience with MariaDB and Valkey.
        </p>

        <h2>Current Role</h2>
        <p>
          I'm a DevOps Engineer at <strong>One Utility Bill</strong>, where I help maintain the infrastructure and tooling that support our internal developer platform. My work includes patching and hardening systems, addressing vulnerabilities, and managing platform and service upgrades with minimal disruption.
        </p>
        <p>
          I build and maintain Ansible playbooks and GitLab pipelines that support the path from automated testing to staged deployments. Observability is also an important part of my role: I use tools including <strong>Datadog, Sentry, and Grafana</strong> to monitor systems, track errors, and help teams identify and diagnose issues. Along the way, I've helped clean up legacy infrastructure and strengthen our tooling.
        </p>

        <h2>Background</h2>
        <p>
          Before moving into DevOps, I worked as a Software Developer and Cloud Engineer in the energy sector. I helped lead the transition to a half-hourly metering system, building scalable .NET APIs and internal testing tools. I also worked across AWS compute, serverless, networking, databases, and observability, and developed a cost-optimization proof of concept that grew into a project I led.
        </p>
        <p>
          That experience, along with my foundations in <strong>C#/.NET, PL/SQL, and SQL Server</strong> and work with GCP, continues to shape how I support application teams and approach infrastructure challenges.
        </p>

        <h2>Personal Projects</h2>

        <ul className="project-list">
          <li className="project-link"><Link to="/projects/magic-mirror">
            <strong>Magic Mirror</strong>: Built from scratch and powered by a Raspberry Pi.
          </Link></li>
          <li className="project-link"><Link to="/projects/game-server">
            <strong>Game Server Box</strong>: Converted a mini Windows PC into a Linux-based, headless game server using Docker.
          </Link></li>
          <li className="project-link"><Link to="/projects/pi-hole">
            <strong>Pi-hole Setup</strong>: Configured a Raspberry Pi to manage network traffic and block unwanted content.
          </Link></li>
          <li className="project-link"><Link to="/projects/personalWebsite">
            <strong>Personal Portfolio Website</strong>: Built with React and TypeScript, hosted on AWS Amplify, and deployed through Git.
          </Link></li>
          <li className="project-link"><Link to="/projects/walking-table">
            <strong>Walking Table (In Progress)</strong>: A robotics project inspired by the Strandbeest, using C# to control motorized legs with plans to integrate AI and computer vision.
          </Link></li>
        </ul>

        <h2>Certifications</h2>
        <div className="certifications">
          <Certifications />
        </div>
        <h2>Philosophy</h2>
        <p>
          I enjoy learning by building, sharing that knowledge, and finding practical ways to make systems simpler and more dependable. My experience across development and cloud engineering helps me approach problems from both the application and infrastructure sides.
        </p>
      </div>
    </div>
  );
};

export default AboutMe;
