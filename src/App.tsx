/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth, getHomePathForRole } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoadingState } from './components/FeedbackStates';

import { SignInPage } from './pages/SignInPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomePage } from './pages/HomePage';
import { CareersPage } from './pages/CareersPage';
import { CareerDetailPage } from './pages/CareerDetailPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { SkillsPage } from './pages/SkillsPage';
import { QuizPage } from './pages/QuizPage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

/** Public "/" entry: Sign In when logged out; redirects to role home when logged in. */
function SignInEntry() {
  const { user, ready } = useAuth();
  if (!ready) {
    return (
      <div className="container py-5">
        <LoadingState message="Preparing Career Guidance Portal..." />
      </div>
    );
  }
  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }
  return <SignInPage />;
}

function RegisterEntry() {
  const { user, ready } = useAuth();
  if (!ready) {
    return (
      <div className="container py-5">
        <LoadingState message="Preparing registration..." />
      </div>
    );
  }
  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }
  return <RegisterPage />;
}

function AppShell() {
  const { user, ready } = useAuth();

  return (
    <div className="cgp-shell">
      <ScrollToTop />
      {/* Navbar renders strictly after login */}
      {user && <Navbar />}
      <main className="cgp-main">
        {!ready ? (
          <div className="container py-5">
            <LoadingState message="Preparing Career Guidance Portal..." />
          </div>
        ) : (
          <Routes>
            {/* Public routes ONLY */}
            <Route path="/" element={<SignInEntry />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/register" element={<RegisterEntry />} />

            {/* Student Home */}
            <Route
              path="/home"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <HomePage />
                </ProtectedRoute>
              }
            />

            {/* Shared authenticated view routes */}
            <Route
              path="/careers"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <CareersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/careers/:id"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <CareerDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <CoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:id"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <CourseDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/opportunities"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <OpportunitiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/skills"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <SkillsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/about"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <AboutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/contact"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <ContactPage />
                </ProtectedRoute>
              }
            />

            {/* Student-only routes */}
            <Route
              path="/quiz"
              element={
                <ProtectedRoute
                  allowedRoles={['student']}
                  deniedNotice="Quiz is available for students only"
                >
                  <QuizPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Teacher / Placement-only route */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <TeacherDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Admin-only route */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Any unknown route redirects to "/" (Sign In if logged out, dashboard if logged in) */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      {user && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
