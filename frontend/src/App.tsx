import { lazy, Suspense, useEffect } from 'react'
import type { ReactNode } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useLanguageStore } from '@/store/languageStore'
import { MotionConfig } from 'framer-motion'
import ScrollToTop from '@/components/motion/ScrollToTop'
import DemoBanner from '@/components/DemoBanner'
import ErrorBoundary from '@/components/ErrorBoundary'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import Layout from '@/components/Layout'
import ProtectedRoute from '@/components/ProtectedRoute'
import PublicLayout from '@/components/PublicLayout'
import PublicOnlyRoute from '@/components/PublicOnlyRoute'
import ToastHost from '@/components/ui/ToastHost'
import { PageSuspense } from '@/components/ui/RouteSkeleton'
import type { SkeletonVariant } from '@/components/ui/RouteSkeleton'
import { pageImports } from '@/routes/pageLoaders'

// Demo chrome (panel, presenter mode, checklist). The literal comparison is replaced at build time,
// so with VITE_USE_MOCK=false this becomes `null` and the whole demo chunk is dropped from the bundle.
const DemoRoot = import.meta.env.VITE_USE_MOCK === 'true'
  ? lazy(() => import('@/components/demo/DemoRoot'))
  : null

const About = lazy(pageImports.About)
const Advisory = lazy(pageImports.Advisory)
const Compare = lazy(pageImports.Compare)
const Dashboard = lazy(pageImports.Dashboard)
const DiseaseDetail = lazy(pageImports.DiseaseDetail)
const FieldDetail = lazy(pageImports.FieldDetail)
const Fields = lazy(pageImports.Fields)
const ForgotPassword = lazy(pageImports.ForgotPassword)
const Help = lazy(pageImports.Help)
const History = lazy(pageImports.History)
const Insights = lazy(pageImports.Insights)
const Landing = lazy(pageImports.Landing)
const Library = lazy(pageImports.Library)
const Login = lazy(pageImports.Login)
const NewScan = lazy(pageImports.NewScan)
const NotFound = lazy(pageImports.NotFound)
const Onboarding = lazy(pageImports.Onboarding)
const Privacy = lazy(pageImports.Privacy)
const Profile = lazy(pageImports.Profile)
const Result = lazy(pageImports.Result)
const Settings = lazy(pageImports.Settings)
const Signup = lazy(pageImports.Signup)
const Terms = lazy(pageImports.Terms)
const UiShowcase = lazy(pageImports.UiShowcase)

/** "/" shows the marketing page to visitors; logged-in users never see it. */
function LandingRoute() {
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = Boolean(user)

  return isAuthenticated
    ? <Navigate to="/dashboard" replace />
    : <Landing />
}

function LanguagePreferenceSync() {
  const user = useAuthStore((state) => state.user)

  useEffect(() => {
    if (user?.settings?.language) {
      useLanguageStore.getState().setLanguage(user.settings.language)
    }
  }, [user?.id, user?.settings?.language])

  return null
}

function Page({
  children,
  variant = 'default',
}: {
  children: ReactNode
  variant?: SkeletonVariant
}) {
  return (
    <PageSuspense variant={variant}>
      {children}
    </PageSuspense>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <LanguagePreferenceSync />
          <ScrollToTop />
          <ToastHost />
          {DemoRoot && <Suspense fallback={null}><DemoRoot /></Suspense>}

          <div className="flex min-h-screen flex-col">
            <DemoBanner />

            <Routes>
              <Route
                path="/"
                element={
                  <Page variant="landing">
                    <LandingRoute />
                  </Page>
                }
              />

              {/* Logged-out only */}
              <Route element={<PublicOnlyRoute />}>
                <Route
                  path="/login"
                  element={<Page variant="form"><Login /></Page>}
                />
                <Route
                  path="/signup"
                  element={<Page variant="form"><Signup /></Page>}
                />
                <Route
                  path="/forgot-password"
                  element={<Page variant="form"><ForgotPassword /></Page>}
                />
              </Route>

              {/* Logged-in only */}
              <Route element={<ProtectedRoute />}>
                <Route
                  path="/welcome"
                  element={<Page variant="form"><Onboarding /></Page>}
                />

                <Route element={<Layout />}>
                  <Route
                    path="/dashboard"
                    element={<Page variant="dashboard"><Dashboard /></Page>}
                  />
                  <Route
                    path="/advisory"
                    element={<Page variant="detail"><Advisory /></Page>}
                  />
                  <Route
                    path="/scan"
                    element={<Page variant="form"><NewScan /></Page>}
                  />
                  <Route
                    path="/insights"
                    element={<Page variant="dashboard"><Insights /></Page>}
                  />
                  <Route
                    path="/scan/result/:id"
                    element={<Page variant="detail"><Result /></Page>}
                  />
                  <Route
                    path="/fields"
                    element={<Page variant="table"><Fields /></Page>}
                  />
                  <Route
                    path="/fields/:id"
                    element={<Page variant="detail"><FieldDetail /></Page>}
                  />
                  <Route
                    path="/history"
                    element={<Page variant="table"><History /></Page>}
                  />
                  <Route
                    path="/compare"
                    element={<Page variant="detail"><Compare /></Page>}
                  />
                  <Route
                    path="/history/:id"
                    element={<Page variant="detail"><Result /></Page>}
                  />
                  <Route
                    path="/profile"
                    element={<Page variant="form"><Profile /></Page>}
                  />
                  <Route
                    path="/settings"
                    element={<Page variant="form"><Settings /></Page>}
                  />
                </Route>
              </Route>

              {/* Public pages */}
              <Route element={<PublicLayout />}>
                <Route
                  path="/library"
                  element={<Page variant="table"><Library /></Page>}
                />
                <Route
                  path="/library/:id"
                  element={<Page variant="detail"><DiseaseDetail /></Page>}
                />
                <Route
                  path="/about"
                  element={<Page variant="detail"><About /></Page>}
                />
                <Route
                  path="/help"
                  element={<Page variant="detail"><Help /></Page>}
                />
                <Route
                  path="/privacy"
                  element={<Page variant="detail"><Privacy /></Page>}
                />
                <Route
                  path="/terms"
                  element={<Page variant="detail"><Terms /></Page>}
                />
              </Route>

              {/* Dev-only component/API playground */}
              {import.meta.env.DEV && (
                <Route
                  path="/__ui"
                  element={<Page><UiShowcase /></Page>}
                />
              )}

              <Route
                path="*"
                element={<Page><NotFound /></Page>}
              />
            </Routes>
          </div>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  )
}
