import { type ReactNode } from 'react';

interface MainLayoutProps {
  children: ReactNode;
}

export const MainLayout = ({ children }: MainLayoutProps) => (
  <div className="min-h-screen bg-background-primary">
    <header className="border-b border-border-primary bg-background-primary px-6 py-4">
      <h1 className="text-t2_heading2 text-text-primary">Time Tracker</h1>
    </header>
    <main className="p-6">{children}</main>
  </div>
);
