import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../../app/PublicLayout';
import { Button } from '../../ui/Button';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { CourseForm } from './CourseForm';
import { createCourse } from './instructorApi';
import { InstructorGuard } from './InstructorGuard';
import './InstructorPages.css';

function CreateCourseContent() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();

  return (
    <section className="instructor-page" aria-labelledby="create-course-heading">
      <div className="container">
        <Link to="/instructor/courses" className="instructor-back">
          Back to my courses
        </Link>

        <div className="instructor-page__header">
          <h1 id="create-course-heading" className="instructor-page__title">
            Create a course
          </h1>
          <p className="instructor-page__lead">
            Start with the basics. The course is saved as a draft, then you can
            add a short description, sections, and lessons before submitting it
            for review.
          </p>
        </div>

        {!isOnline && (
          <div className="instructor-offline-note" role="status">
            <p>
              You are offline. Reconnect to create a course. The form below is
              read-only until your connection returns.
            </p>
            <Button variant="outline" disabled>
              Save draft
            </Button>
          </div>
        )}

        <div className="instructor-panel">
          <CourseForm
            mode="create"
            submitLabel="Create draft course"
            successMessage="Draft created."
            disabled={!isOnline}
            onSubmit={async (values) => {
              const result = await createCourse({
                title: values.title,
                price: values.priceMinorUnits,
                currency: values.currency,
                level: values.level,
                language: values.language,
              });

              navigate(`/instructor/courses/${result.courseId}`, {
                state: { created: true },
              });
            }}
          />
        </div>
      </div>
    </section>
  );
}

export function CreateCoursePage() {
  useEffect(() => {
    document.title = 'Create a course — SkillSync';
  }, []);

  return (
    <PublicLayout>
      <InstructorGuard>
        <CreateCourseContent />
      </InstructorGuard>
    </PublicLayout>
  );
}
