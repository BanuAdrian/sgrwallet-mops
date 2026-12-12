import { Navigate, Route, Routes } from 'react-router-dom';
import PropTypes from 'prop-types';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ManagerRegistrationPage from './pages/ManagerRegistrationPage';
import AdminUsersPage from './pages/AdminUsersPage';
import ManagerStatsPage from './pages/ManagerStatsPage';

function ProtectedRoute({ children }) {
  return localStorage.getItem('sgr_token') ? children : <Navigate to="/" replace />;
}

function AdminRoute({ children }) {
  const role = localStorage.getItem('sgr_role')?.toUpperCase();
  if (!localStorage.getItem('sgr_token')) {
    return <Navigate to="/" replace />;
  }
  return role === 'ADMIN' ? children : <Navigate to="/dashboard" replace />;
}
AdminRoute.propTypes = {
  children: PropTypes.node.isRequired
};

function ManagerRoute({ children }) {
  const role = localStorage.getItem('sgr_role')?.toUpperCase();
  if (!localStorage.getItem('sgr_token')) {
    return <Navigate to="/" replace />;
  }
  ManagerRoute.propTypes = {
    children: PropTypes.node.isRequired
  };
  return role === 'MANAGER' ? children : <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/register-manager" element={<ManagerRegistrationPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/manager/statistics" element={<ManagerRoute><ManagerStatsPage /></ManagerRoute>} />
      <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired
};

export default App;
