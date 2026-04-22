import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Analyze from './pages/Analyze';
import Result from './pages/Result';
import Reports from './pages/Reports';
import ReportDetails from './pages/ReportDetails';
import Profile from './pages/Profile';

// Pages that should NOT show footer (loading/animation pages)
const noFooterPaths = ['/analyze'];

const AppLayout = ({ darkMode, toggleDarkMode }) => {
  const location = useLocation();
  const showFooter = !noFooterPaths.some((p) => location.pathname.startsWith(p));

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
      <main className="flex-1">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/upload/:type" element={<Upload />} />
            <Route path="/analyze/:id" element={<Analyze />} />
            <Route path="/result/:id" element={<Result />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/report/:id" element={<ReportDetails />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {showFooter && <Footer />}
    </div>
  );
};

const App = () => {
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('instadex_dark_mode');
    if (stored !== null) return stored === 'true';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('instadex_dark_mode', String(darkMode));
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
