export const pageImports = {
  About: () => import('@/pages/About'),
  Advisory: () => import('@/pages/Advisory'),
  Compare: () => import('@/pages/Compare'),
  Dashboard: () => import('@/pages/Dashboard'),
  DiseaseDetail: () => import('@/pages/DiseaseDetail'),
  FieldDetail: () => import('@/pages/FieldDetail'),
  Fields: () => import('@/pages/Fields'),
  ForgotPassword: () => import('@/pages/ForgotPassword'),
  Help: () => import('@/pages/Help'),
  History: () => import('@/pages/History'),
  Insights: () => import('@/pages/Insights'),
  Landing: () => import('@/pages/Landing'),
  Library: () => import('@/pages/Library'),
  Login: () => import('@/pages/Login'),
  NewScan: () => import('@/pages/NewScan'),
  NotFound: () => import('@/pages/NotFound'),
  Onboarding: () => import('@/pages/Onboarding'),
  Privacy: () => import('@/pages/Privacy'),
  Profile: () => import('@/pages/Profile'),
  Result: () => import('@/pages/Result'),
  Settings: () => import('@/pages/Settings'),
  Signup: () => import('@/pages/Signup'),
  Terms: () => import('@/pages/Terms'),
  UiShowcase: () => import('@/pages/UiShowcase'),
}

const routeLoaders: Array<{
  matches: (path: string) => boolean
  load: () => Promise<unknown>
}> = [
  { matches: (path) => path === '/', load: pageImports.Landing },
  { matches: (path) => path === '/login', load: pageImports.Login },
  { matches: (path) => path === '/signup', load: pageImports.Signup },
  { matches: (path) => path === '/forgot-password', load: pageImports.ForgotPassword },
  { matches: (path) => path === '/welcome', load: pageImports.Onboarding },
  { matches: (path) => path === '/dashboard', load: pageImports.Dashboard },
  { matches: (path) => path === '/advisory', load: pageImports.Advisory },
  { matches: (path) => path === '/scan', load: pageImports.NewScan },
  { matches: (path) => path === '/insights', load: pageImports.Insights },
  { matches: (path) => path.startsWith('/scan/result/'), load: pageImports.Result },
  { matches: (path) => path === '/fields', load: pageImports.Fields },
  { matches: (path) => /^\/fields\/[^/]+$/.test(path), load: pageImports.FieldDetail },
  { matches: (path) => path === '/history', load: pageImports.History },
  { matches: (path) => path === '/compare', load: pageImports.Compare },
  { matches: (path) => /^\/history\/[^/]+$/.test(path), load: pageImports.Result },
  { matches: (path) => path === '/profile', load: pageImports.Profile },
  { matches: (path) => path === '/settings', load: pageImports.Settings },
  { matches: (path) => path === '/library', load: pageImports.Library },
  { matches: (path) => /^\/library\/[^/]+$/.test(path), load: pageImports.DiseaseDetail },
  { matches: (path) => path === '/about', load: pageImports.About },
  { matches: (path) => path === '/help', load: pageImports.Help },
  { matches: (path) => path === '/privacy', load: pageImports.Privacy },
  { matches: (path) => path === '/terms', load: pageImports.Terms },
  { matches: (path) => path === '/__ui', load: pageImports.UiShowcase },
]

export function prefetchRoute(pathname: string): void {
  const route = routeLoaders.find(({ matches }) => matches(pathname))

  if (route) {
    void route.load().catch(() => undefined)
  }
}
