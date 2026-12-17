import Footer from '@/components/Footer'
import Layout from '@/components/Layout'
import Navbar from '@/components/Navbar'
import PublicNavbar from '@/components/PublicNavbar'
import { useAuth } from '@/hooks/useAuth'

/**
 * DECISION (public pages: /about, /help, /privacy, /terms): they are public, but a logged-in user
 * should not lose their navigation. PublicLayout reuses Layout and only swaps header and footer:
 * the full Navbar + compact footer when logged in, a simplified bar + full footer when logged out.
 * Login and Signup render no navbar at all.
 */
export default function PublicLayout() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Layout header={<Navbar />} /> : <Layout header={<PublicNavbar />} footer={<Footer />} />
}
