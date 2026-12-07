import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/AuthContext';
import { PublicLayout } from './app/PublicLayout';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { LandingPage } from './features/discovery/LandingPage';
import { LinkButton } from './ui/Button';

function NotFoundScreen() {
  return (
    <PublicLayout>
      <div className="container reading-container not-found-page">
        <h1>Page not found</h1>
        <p className="not-found-page__desc">
          The page you asked for could not be found.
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
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
