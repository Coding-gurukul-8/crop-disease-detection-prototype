import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-neutral-600">The page you are looking for does not exist.</p>
      <Link to="/" className="mt-4 inline-block font-medium text-primary-700 underline">
        Go to home
      </Link>
    </main>
  )
}
