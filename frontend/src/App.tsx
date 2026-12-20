import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { AdminProvider } from './context/AdminContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminProtectedRoute from './components/admin/AdminProtectedRoute';
import AdminLayout from './components/admin/AdminLayout';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import Sidebar from './components/common/Sidebar';
import { useAuth } from './context/useAuth';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import Dashboard from './pages/Dashboard';
import ResumeEditor from './pages/ResumeEditor';
import InterviewPrep from './pages/InterviewPrep';
import Profile from './pages/Profile';
import Home from './pages/Home';
import Roadmap from './pages/Roadmap';
import Contact from './pages/Contact';
import Pricing from './pages/Pricing';
import AptitudeTest from './pages/AptitudeTest';
import JobSearch from './pages/job/JobSearch';
import JobDetails from './pages/job/JobDetails';
import Interviews from './pages/job/Interviews';
import ManageApplicants from './pages/job/ManageApplicants';
import SavedJobs from './pages/job/SavedJobs';
import Applications from './pages/job/Applications';
import PostJob from './pages/job/PostJob';
import PermissionRoute from './components/auth/PermissionRoute';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminResumes from './pages/admin/AdminResumes';
import AdminAptitudeTests from './pages/admin/AdminAptitudeTests';
import AdminAdmins from './pages/admin/AdminAdmins';
import AdminSettings from './pages/admin/AdminSettings';
import SuperAdminDashboard from './pages/admin/SuperAdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import AddUser from './pages/admin/AddUser';
import Moderators from './pages/admin/Moderators';
import ActivityLogs from './pages/admin/ActivityLogs';
import Permissions from './pages/admin/Permissions';
import Support from './pages/Support';
import AdminSupport from './pages/admin/AdminSupport';
import AdminSubscriptions from './pages/admin/AdminSubscriptions';
import RequireRole from './components/admin/RequireRole';
import PrepPilotChatWidget from './components/chat/PrepPilotChatWidget';
import Notifications from './pages/Notifications';

const AppLayout = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isWorkspaceRoute = /^\/(dashboard|resume|interview|interviews|notifications|profile|roadmap|aptitude|jobs|saved-jobs|applications|support)(\/|$)/.test(pathname);
  const showWorkspace = Boolean(user && isWorkspaceRoute);

  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <Navbar />
      <div className="flex min-w-0 flex-1">
        {showWorkspace && <Sidebar />}
        <main className="min-w-0 grow bg-base-200">
          <Outlet />
        </main>
      </div>
      {!showWorkspace && <Footer />}
      {showWorkspace && <PrepPilotChatWidget />}
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <AdminProvider>
            <Routes>
              <Route element={<AppLayout />}>
                {/* Public Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/pricing" element={<Pricing />} />


                {/* Protected Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/resume"
                  element={
                    <ProtectedRoute>
                      <ResumeEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/interview"
                  element={
                    <ProtectedRoute>
                      <InterviewPrep />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/roadmap"
                  element={
                    <ProtectedRoute>
                      <Roadmap />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/support"
                  element={
                    <ProtectedRoute>
                      <Support />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/aptitude"
                  element={
                    <ProtectedRoute>
                      <AptitudeTest />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/jobs"
                  element={
                    <ProtectedRoute>
                      <JobSearch />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/jobs/:jobId"
                  element={
                    <ProtectedRoute>
                      <JobDetails />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/jobs/:jobId/applicants"
                  element={
                    <PermissionRoute permission="job:view">
                      <ManageApplicants />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="/saved-jobs"
                  element={
                    <ProtectedRoute>
                      <SavedJobs />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/applications"
                  element={
                    <ProtectedRoute>
                      <Applications />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/interviews"
                  element={
                    <ProtectedRoute>
                      <Interviews />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notifications />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/jobs/create"
                  element={
                    <PermissionRoute permission="job:create">
                      <PostJob />
                    </PermissionRoute>
                  }
                />

                {/* 404 - Catch all */}
                <Route
                  path="*"
                  element={
                    <Navigate to="/" replace />
                  }
                />
              </Route>

              {/* Admin Routes */}
              <Route
                path="/admin/login"
                element={
                  <AdminLogin />
                }
              />
              <Route
                element={
                  <AdminProtectedRoute />
                }
              >
                <Route
                  path="/admin"
                  element={
                    <AdminLayout>
                      <AdminDashboard />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <AdminLayout>
                      <AdminDashboard />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/super"
                  element={
                    <RequireRole roles={['superadmin']}>
                      <AdminLayout>
                        <SuperAdminDashboard />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <RequireRole roles={['superadmin', 'moderator']}>
                      <AdminLayout>
                        <UserManagement />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/users/add"
                  element={
                    <RequireRole roles={['superadmin']}>
                      <AdminLayout>
                        <AddUser />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/moderators"
                  element={
                    <RequireRole roles={['superadmin']}>
                      <AdminLayout>
                        <Moderators />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/permissions"
                  element={
                    <RequireRole roles={['superadmin', 'moderator']}>
                      <AdminLayout>
                        <Permissions />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/activity-logs"
                  element={
                    <RequireRole roles={['superadmin', 'moderator']}>
                      <AdminLayout>
                        <ActivityLogs />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/resumes"
                  element={
                    <AdminLayout>
                      <AdminResumes />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/aptitude-tests"
                  element={
                    <AdminLayout>
                      <AdminAptitudeTests />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/support"
                  element={
                    <AdminLayout>
                      <AdminSupport />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/subscriptions"
                  element={
                    <RequireRole roles={['Admin', 'superadmin']}>
                      <AdminLayout>
                        <AdminSubscriptions />
                      </AdminLayout>
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/admins"
                  element={
                    <AdminLayout>
                      <AdminAdmins />
                    </AdminLayout>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <AdminLayout>
                      <AdminSettings />
                    </AdminLayout>
                  }
                />
              </Route>
            </Routes>
          </AdminProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;