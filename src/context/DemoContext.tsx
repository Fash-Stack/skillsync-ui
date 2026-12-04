import { createContext, useContext, useState, type ReactNode } from 'react';

interface DemoContextValue {
  isSignedIn: boolean;
  setIsSignedIn: (value: boolean) => void;
  enrolledSlugs: string[];
  isEnrolled: (slug: string) => boolean;
  enrollInCourse: (slug: string) => void;
  unenrollFromCourse: (slug: string) => void;
}

const DemoContext = createContext<DemoContextValue | undefined>(undefined);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [enrolledSlugs, setEnrolledSlugs] = useState<string[]>([]);

  const isEnrolled = (slug: string) => enrolledSlugs.includes(slug);

  const enrollInCourse = (slug: string) => {
    setEnrolledSlugs((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
    setIsSignedIn(true);
  };

  const unenrollFromCourse = (slug: string) => {
    setEnrolledSlugs((prev) => prev.filter((item) => item !== slug));
  };

  return (
    <DemoContext.Provider
      value={{
        isSignedIn,
        setIsSignedIn,
        enrolledSlugs,
        isEnrolled,
        enrollInCourse,
        unenrollFromCourse,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error('useDemo must be used inside DemoProvider');
  }
  return ctx;
}
