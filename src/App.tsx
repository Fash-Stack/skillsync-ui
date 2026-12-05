import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/AuthContext';
import { PublicLayout } from './app/PublicLayout';
import { LandingPage } from './features/discovery/LandingPage';
import { LinkButton } from './ui/Button';

function PendingAuthScreen({ title, description }: { title: string; description: string }) {
  return (
    <PublicLayout>
      <div className="container reading-container" style={{ paddingBlock: 'var(--space-12)' }}>
        <h1>{title}</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-6)' }}>
          {description}
        </p>
        <LinkButton to="/" variant="outline">
          Back to home
        </LinkButton>
      </div>
    </PublicLayout>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/register"
            element={
              <PendingAuthScreen
                title="Create your account"
                description="The Register screen is next after you review the landing page."
              />
            }
          />
          <Route
            path="/login"
            element={
              <PendingAuthScreen
                title="Log in"
                description="The Log in screen is next after you review the landing page."
              />
            }
          />
          <Route
            path="*"
            element={
              <PendingAuthScreen
                title="Page not found"
                description="The page you asked for could not be found."
              />
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
