import React, { useEffect, useState } from 'react';
import { generateClient } from "aws-amplify/data";
import type { Schema } from '../../amplify/data/resource'; // Adjust the path if necessary
import Certifications from '../global/tsx/certifications';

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
      <div className="page-intro">
        <p className="eyebrow"><span></span> ALWAYS LEARNING</p>
        <h1 className="accomplishments-title">Progress, not <em>perfection.</em></h1>
        <p>A look at the milestones, certifications, and goals shaping what comes next.</p>
      </div>
      
      <div className="certifications">
        <div className="collection-heading"><h2>Certifications</h2><span>THE MILESTONES</span></div>

        <Certifications />
      </div>

      <div className="projects-goals">
        <div className="collection-heading"><h2>Current & Future Goals</h2><span>WHAT'S NEXT</span></div>
        <div className="table-scroll">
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
    </div>
  );
};

export default Accomplishments;