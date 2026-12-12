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
import History from '@/pages/History'
import Login from '@/pages/Login'
import NewScan from '@/pages/NewScan'
import NotFound from '@/pages/NotFound'
import Profile from '@/pages/Profile'
import Result from '@/pages/Result'
import Signup from '@/pages/Signup'
import UiShowcase from '@/pages/UiShowcase'

function RootRedirect() {
  const { isAuthenticated } = useAuth()
  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />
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
            <Route path="/" element={<RootRedirect />} />

            {/* Logged-out only */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </Route>

            {/* Logged-in only: ProtectedRoute -> Layout (the single Navbar) -> page */}
            <Route element={<ProtectedRoute />}>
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
