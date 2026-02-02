import { Sidebar } from './Sidebar';
import { Toaster } from '../ui/sonner';

export const Layout = ({ children }) => {
  return (
    <div className="app-container bg-slate-50/50">
      <div className="noise-overlay" />
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
      <Toaster position="top-right" />
    </div>
  );
};
