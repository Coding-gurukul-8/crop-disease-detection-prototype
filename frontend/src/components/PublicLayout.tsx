import Layout from '@/components/Layout'
import Navbar from '@/components/Navbar'
import PublicNavbar from '@/components/PublicNavbar'
import { useAuth } from '@/hooks/useAuth'

/**
 * DECISION (/about): About is a public page, but a logged-in user should not lose their
 * navigation when they open it. So /about is wrapped in PublicLayout, which reuses Layout and
 * only swaps the header: the full Navbar when logged in, a simplified bar (logo + "Log in" /
 * "Sign up") when logged out. Login and Signup render no navbar at all.
 */
export default function PublicLayout() {
  const { isAuthenticated } = useAuth()
  return <Layout header={isAuthenticated ? <Navbar /> : <PublicNavbar />} />
}
