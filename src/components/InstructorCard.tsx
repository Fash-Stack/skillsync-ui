import { Link } from 'react-router-dom';
import type { Instructor } from '../data/sampleData';
import './InstructorCard.css';

interface InstructorCardProps {
  instructor: Instructor;
  showBio?: boolean;
}

export function InstructorCard({ instructor, showBio = false }: InstructorCardProps) {
  return (
    <div className="instructor-card">
      <div className="instructor-card__header">
        <div className="instructor-card__avatar" aria-hidden="true">
          {instructor.initials}
        </div>
        <div className="instructor-card__info">
          <div className="instructor-card__name-row">
            <Link to={`/instructors/${instructor.id}`} className="instructor-card__name">
              {instructor.name}
            </Link>
            {instructor.identityChecked && (
              <span className="badge badge--success">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M6.5 11.5L3 8l1.1-1.1 2.4 2.4 5.4-5.4L13 5l-6.5 6.5z" />
                </svg>
                Identity checked
              </span>
            )}
          </div>
          <p className="instructor-card__skill">{instructor.skillLine}</p>
        </div>
      </div>

      {showBio && <p className="instructor-card__bio">{instructor.bio}</p>}
    </div>
  );
}
