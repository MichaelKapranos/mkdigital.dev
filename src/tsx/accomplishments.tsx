import React, { useRef, useEffect, useState } from 'react';
import '../css/accomplishments.css';
import { generateClient } from "aws-amplify/data";
import type { Schema } from '../../amplify/data/resource'; // Adjust the path if necessary

const client = generateClient<Schema>();

type Goal = {
  id: string;
  title: string | null;
  task: string | null;
  status: string | null;
  createdAt: string;
  updatedAt: string;
};

const Accomplishments: React.FC = () => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -210, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 210, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if (scrollRef.current) {
        if (scrollRef.current.scrollLeft + scrollRef.current.clientWidth >= scrollRef.current.scrollWidth) {
          scrollRef.current.scrollLeft = 0;
        } else {
          scrollRef.current.scrollBy({ left: 210, behavior: 'smooth' });
        }
      }
    }, 3000); // Adjust the interval as needed

    return () => clearInterval(interval);
  }, []);

  const [currentGoals, setCurrentGoals] = useState<Goal[]>([]);
  const [goalsError, setGoalsError] = useState<string | null>(null);

  useEffect(() => {
    const currentGoalModel = client.models?.CurrentGoal;
    if (!currentGoalModel) {
      console.warn('CurrentGoal model is missing from the configured Amplify API.');
      setGoalsError('Goal data is unavailable in the configured Amplify API.');
      return;
    }

    try {
      const subscription = currentGoalModel.observeQuery().subscribe({
        next: (data) => {
          const orderedStatuses = ['Done', 'In Progress', 'Not Started'];
          const sortedGoals = (data.items as Goal[]).sort((a, b) => {
            return orderedStatuses.indexOf(a.status ?? '') - orderedStatuses.indexOf(b.status ?? '');
          });
          setCurrentGoals(sortedGoals);
          setGoalsError(null);
        },
        error: (error: unknown) => {
          console.error('Error fetching current goals:', error);
          setGoalsError('Goal data could not be loaded from the configured Amplify API.');
        },
      });

      return () => {
        subscription.unsubscribe();
      };
    } catch (error) {
      console.error('Error fetching current goals:', error);
      setGoalsError('Goal data could not be loaded from the configured Amplify API.');
    }
  }, []);

  return (
    <div className="accomplishments-container">
      <h1 className="accomplishments-title">Goals & Accomplishments</h1>
      
      <div className="certifications">
        <h2 style={{ width: '100%' }}>Certifications</h2>

        <div className="certifications-wrapper">
          <button className="scroll-btn left" onClick={scrollLeft}>&lt;</button>
          <div className="certifications-scroll" ref={scrollRef}>
            <div className="credly-badge">
              <a href="https://www.credly.com/badges/36c93887-ab85-4615-bc35-bea4f7181064" target="_blank" rel="noopener noreferrer">
                <img src="https://images.credly.com/images/00634f82-b07f-4bbd-a6bb-53de397fc3a6/image.png" alt="Credly Badge 1" />
              </a>
            </div>
            <div className="credly-badge">
              <a href="https://www.credly.com/badges/436fccd1-d732-49ed-97fe-574bdadb35b3" target="_blank" rel="noopener noreferrer">
                <img src="https://images.credly.com/size/340x340/images/0e284c3f-5164-4b21-8660-0d84737941bc/image.png" alt="Credly Badge 2" />
              </a>
            </div>
            <div className="credly-badge">
              <a href="https://www.credly.com/badges/a81169e4-13ce-49ae-a7a4-07ad68bce4d9/public_url" target="_blank" rel="noopener noreferrer">
                <img src="https://images.credly.com/size/340x340/images/08096465-cbfc-4c3e-93e5-93c5aa61f23e/image.png" alt="Credly Badge 3" />
              </a>
            </div>
          </div>
          <button className="scroll-btn right" onClick={scrollRight}>&gt;</button>
        </div>
      </div>

      <div className="projects-goals">
        <h2>Current & Future Goals</h2>
        <table className="goals-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Description</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {goalsError ? (
              <tr>
                <td colSpan={3} role="alert">{goalsError}</td>
              </tr>
            ) : currentGoals.length === 0 ? (
              <tr>
                <td colSpan={3}>No goals have been added yet.</td>
              </tr>
            ) : currentGoals.map((goal) => (
              <tr key={goal.id}>
                <td>{goal.title}</td>
                <td>{goal.task}</td>
                <td>{goal.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Accomplishments;