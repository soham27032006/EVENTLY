import { lazy } from 'react'

// Loaded on demand; the Suspense boundary inside Layout covers it.
const Landing = lazy(() => import('../pages/Landing'))

// '/' is the Landing page for every role, so the sidebar "Home" button opens
// Home. Organiser dashboard links go to '/org/events' directly.
export default function RoleHome() {
  return <Landing />
}
