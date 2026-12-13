import { MotionConfig } from 'framer-motion'
import ScrollToTop from '@/components/motion/ScrollToTop'
import DemoBanner from '@/components/DemoBanner'
import ErrorBoundary from '@/components/ErrorBoundary'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from '@/components/Layout'
import ProtectedRoute from '@/components/ProtectedRoute'
import PublicLayout from '@/components/PublicLayout'
import PublicOnlyRoute from '@/components/PublicOnlyRoute'
import ToastHost from '@/components/ui/ToastHost'
import { useAuth } from '@/hooks/useAuth'
import About from '@/pages/About'
import Dashboard from '@/pages/Dashboard'
import ForgotPassword from '@/pages/ForgotPassword'
import Help from '@/pages/Help'
import History from '@/pages/History'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import NewScan from '@/pages/NewScan'
import NotFound from '@/pages/NotFound'
import Onboarding from '@/pages/Onboarding'
import Privacy from '@/pages/Privacy'
import Profile from '@/pages/Profile'
import Result from '@/pages/Result'
import Signup from '@/pages/Signup'
import Terms from '@/pages/Terms'
import UiShowcase from '@/pages/UiShowcase'

/** "/" shows the marketing page to visitors; logged-in users never see it (P29 supersedes P6 item 2 here). */
function LandingRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Landing />
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <ToastHost />
        <div className="flex min-h-screen flex-col">
          <DemoBanner />
          <Routes>
            <Route path="/" element={<LandingRoute />} />

            {/* Logged-out only */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>

            {/* Logged-in only: ProtectedRoute -> Layout (the single Navbar) -> page */}
            <Route element={<ProtectedRoute />}>
              {/* First-run wizard: protected, full-screen (no Navbar). ProtectedRoute sends onboarded === false users here. */}
              <Route path="/welcome" element={<Onboarding />} />
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/scan" element={<NewScan />} />
                <Route path="/scan/result/:id" element={<Result />} />
                <Route path="/history" element={<History />} />
                <Route path="/history/:id" element={<Result />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
            </Route>

            {/* Public, but shows the full Navbar when logged in (see PublicLayout) */}
            <Route element={<PublicLayout />}>
              <Route path="/about" element={<About />} />
              <Route path="/help" element={<Help />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
            </Route>

            {/* Dev-only component/API playground (removed from production builds) */}
            {import.meta.env.DEV && <Route path="/__ui" element={<UiShowcase />} />}

            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  )
}
