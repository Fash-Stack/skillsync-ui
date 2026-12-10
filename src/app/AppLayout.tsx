import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import './AppLayout.css';

interface AppLayoutProps {
  children: ReactNode;
  /** Shown in the <title> and as the visible page heading area label */
  pageTitle: string;
}

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="6" fill="#0B5E57" />
      <path
        d="M7 19L12 14L16 17L21 9"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21" cy="9" r="2.5" fill="#F2B33D" />
    </svg>
  );
}

function rolePrimaryLabel(roles: string[]): string {
  if (roles.includes('Admin')) return 'Admin';
  if (roles.includes('Instructor')) return 'Instructor';
  return 'Student';
}

function roleBadgeTone(roles: string[]): 'teal' | 'amber' | 'dark' {
  if (roles.includes('Admin')) return 'dark';
  if (roles.includes('Instructor')) return 'teal';
  return 'amber';
}

// dashboardPathForRole is used only in DashboardRouter — not exported from here

interface NavItemProps {
  to: string;
  label: string;
}

function SideNavItem({ to, label }: NavItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        ['app-nav__item', isActive ? 'app-nav__item--active' : ''].filter(Boolean).join(' ')
      }
    >
      {label}
    </NavLink>
  );
}

function BottomNavItem({ to, label }: NavItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        ['app-bottom-nav__item', isActive ? 'app-bottom-nav__item--active' : ''].filter(Boolean).join(' ')
      }
    >
      {label}
    </NavLink>
  );
}

export function AppLayout({ children, pageTitle }: AppLayoutProps) {
  const { meRoles, logout } = useAuth();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();

  const primaryRole = rolePrimaryLabel(meRoles);
  const badgeTone = roleBadgeTone(meRoles);

  const hasStudent = true;
  const hasInstructor = meRoles.includes('Instructor');
  const hasAdmin = meRoles.includes('Admin');
  const multiRole = [hasInstructor, hasAdmin].filter(Boolean).length > 0;

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {!isOnline && (
        <div className="offline-strip" role="status" aria-live="polite">
          <div className="container offline-strip__inner">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M10 2L1 18h18L10 2zm-1 6h2v4H9V8zm0 6h2v2H9v-2z" />
            </svg>
            <span>You are offline. Some actions are unavailable until you reconnect.</span>
          </div>
        </div>
      )}

      {/* Top bar — always visible */}
      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/" className="brand-link app-header__brand">
            <BrandMark />
            <span>SkillSync</span>
          </Link>

          <div className="app-header__right">
            <Badge tone={badgeTone} className="app-header__role">
              {primaryRole}
            </Badge>
            <Button
              variant="outline"
              size="small"
              onClick={() => void handleLogout()}
              className="app-header__logout"
            >
              Log out
            </Button>
          </div>
        </div>
      </header>

      <div className="app-body">
        {/* Sidebar — desktop only */}
        <nav className="app-sidebar" aria-label="Main navigation">
          <div className="app-sidebar__inner">
            <div className="app-sidebar__section">
              <p className="app-sidebar__label">Your dashboards</p>
              <SideNavItem to="/dashboard/student" label="Student" />
              {hasInstructor && (
                <SideNavItem to="/dashboard/instructor" label="Instructor" />
              )}
              {hasAdmin && (
                <SideNavItem to="/dashboard/admin" label="Admin" />
              )}
            </div>

            <div className="app-sidebar__section">
              <p className="app-sidebar__label">Catalogue</p>
              <SideNavItem to="/courses" label="Browse courses" />
            </div>

            {hasInstructor && (
              <div className="app-sidebar__section">
                <p className="app-sidebar__label">Instructor</p>
                <SideNavItem to="/instructor/courses" label="My courses" />
              </div>
            )}

            {hasAdmin && (
              <div className="app-sidebar__section">
                <p className="app-sidebar__label">Admin</p>
                <SideNavItem to="/admin/reviews" label="Review queue" />
              </div>
            )}

            <div className="app-sidebar__footer">
              <Button
                variant="outline"
                size="small"
                fullWidth
                onClick={() => void handleLogout()}
              >
                Log out
              </Button>
            </div>
          </div>
        </nav>

        {/* Main content */}
        <main
          id="main-content"
          className="app-main"
          aria-label={pageTitle}
          tabIndex={-1}
        >
          {multiRole && (
            <div className="app-role-switcher">
              <span className="app-role-switcher__label">Switch dashboard:</span>
              <div className="app-role-switcher__links">
                {hasStudent && (
                  <Link
                    to="/dashboard/student"
                    className="app-role-switcher__link"
                  >
                    Student
                  </Link>
                )}
                {hasInstructor && (
                  <Link
                    to="/dashboard/instructor"
                    className="app-role-switcher__link"
                  >
                    Instructor
                  </Link>
                )}
                {hasAdmin && (
                  <Link
                    to="/dashboard/admin"
                    className="app-role-switcher__link"
                  >
                    Admin
                  </Link>
                )}
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Bottom tab bar — mobile only */}
      <nav className="app-bottom-nav" aria-label="Main navigation">
        <BottomNavItem to="/dashboard/student" label="Student" />
        {hasInstructor && (
          <BottomNavItem to="/dashboard/instructor" label="Instructor" />
        )}
        {hasAdmin && (
          <BottomNavItem to="/dashboard/admin" label="Admin" />
        )}
        <BottomNavItem to="/courses" label="Courses" />
      </nav>
    </div>
  );
}


