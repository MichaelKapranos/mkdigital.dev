
import React from 'react';
import { Link } from 'react-router-dom';
import Certifications from '../global/tsx/certifications';

const AboutMe: React.FC = () => {
  return (
    <div className="aboutMe-container">
      <section className="hero">
        <p className="eyebrow"><span></span> PERSONAL PORTFOLIO</p>
        <h1 className="aboutMe-title">Michael <em>Kapranos.</em></h1>
        <p className="hero-role">Software Developer & Cloud Engineer</p>
        <p className="hero-intro">I build scalable software and cloud solutions, combining hands-on development with a curiosity for solving complex problems.</p>
        <div className="expertise">
          <span className="expertise-label">CORE TECHNOLOGIES</span>
          <ul aria-label="Core technologies">
            <li>C# & .NET</li>
            <li>AWS</li>
            <li>GCP</li>
            <li>PL/SQL & SQL Server</li>
          </ul>
        </div>
      </section>
      <div className="section-heading"><h2>About me<span>.</span></h2></div>
      <div className="aboutMe-content">
        <p>
          My core expertise lies in <strong>C# and .NET</strong>, complemented by extensive experience in <strong>PL/SQL</strong> and <strong>SQL Server</strong>. Over the past few years, I’ve expanded into <strong>AWS</strong> and <strong>GCP</strong>, working with services like EC2, Lambda, CloudFormation, CloudWatch, X-Ray, Aurora, Redshift, Amplify, Route 53, and more.
        </p>
        
        <h2>Current Role</h2>
        <p>
          I currently work at Callisto as a Software Developer and Cloud Engineer, where I transitioned from MDS to take on more cloud-focused responsibilities. This move allowed me to work directly with AWS technologies on high-impact projects, particularly within the energy sector. One of my key contributions has been helping lead the transition to a new half-hourly metering system, where I developed scalable, high-performance APIs using .NET Core to facilitate seamless data exchange between on-premise systems and external platforms.
        </p>
        <p>
          I’ve also built internal tools to support the testing team, using Cucumber and .NET Core to streamline validation processes. My work often involves processing large volumes of data through Oracle and AWS, and I’ve developed data transformation tools to ensure consistency and reliability across processing flows. In addition to development, I frequently diagnose and resolve issues using observability tools like CloudWatch, X-Ray, and CloudTrail, and have worked with services such as Lambda, EC2, Aurora, Redshift (including Redshift Serverless), and Grafana.
        </p>
        <p>
          Recognizing the importance of cost efficiency, I independently developed a proof of concept using AWS Cost and Usage Reporting (CUR), Aurora, and QuickSight to visualize and analyze system usage. This initiative led to a broader cost optimization project, which I now lead. I also collaborate directly with AWS tutors to refine technical solutions and am currently building a volume-persistent testing framework that replicates live data flows using CI/CD pipelines, AWS X-Ray, and Cucumber.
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
            <strong>Personal Portfolio Website</strong>: Created and developed in the cloud with the use of Amplify and GIT. All infrastructure/routing created manually.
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
          I thrive on solving complex problems and learning new technologies. Whether it's diving into a new cloud service or building something from scratch, I’m always looking for the next challenge that pushes me to grow. My self-motivation and adaptability have helped me succeed in both professional and personal development projects.
        </p>
      </div>
    </div>
  );
};

export default AboutMe;
