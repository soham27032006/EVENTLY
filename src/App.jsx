import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import PublicNavbar from './components/layout/PublicNavbar.jsx'
import Footer from './components/layout/Footer.jsx'
import DashboardShell from './components/layout/DashboardShell.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
import StudentHome from './pages/dashboard/StudentHome.jsx'
import StudentRegistrations from './pages/dashboard/StudentRegistrations.jsx'
import StudentActivity from './pages/dashboard/StudentActivity.jsx'
import OrganizerHome from './pages/dashboard/OrganizerHome.jsx'
import OrganizerEvents from './pages/dashboard/OrganizerEvents.jsx'
import EventFormPage from './pages/dashboard/EventFormPage.jsx'
import EventWorkspace from './pages/dashboard/workspace/EventWorkspace.jsx'
import WorkspaceOverview from './pages/dashboard/workspace/WorkspaceOverview.jsx'
import WorkspaceAttendees from './pages/dashboard/workspace/WorkspaceAttendees.jsx'
import WorkspaceCheckin from './pages/dashboard/workspace/WorkspaceCheckin.jsx'
import BrowseEvents from './pages/events/BrowseEvents.jsx'
import EventDetail from './pages/events/EventDetail.jsx'
import RegisterPage from './pages/events/RegisterPage.jsx'
import FeedbackPage from './pages/events/FeedbackPage.jsx'
import TicketPage from './pages/TicketPage.jsx'
import WorkspaceFeedback from './pages/dashboard/workspace/WorkspaceFeedback.jsx'

function DashboardIndex() {
  const { isLoggedIn, role } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  if (role === 'organizer') {
    return <DashboardShell><OrganizerHome /></DashboardShell>
  }
  return <DashboardShell><StudentHome /></DashboardShell>
}

function ProtectedRoute({ allowedRole, children }) {
  const { isLoggedIn, role } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  if (allowedRole && role !== allowedRole) return <Navigate to="/dashboard" replace />
  return <DashboardShell>{children}</DashboardShell>
}

export default function App() {
  const location = useLocation()
  const isDashboard = location.pathname.startsWith('/dashboard')
  const isTicket = location.pathname.startsWith('/tickets')

  return (
    <>
      {!isDashboard && !isTicket && <PublicNavbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/events" element={<BrowseEvents />} />
        <Route path="/events/:slug/register" element={<RegisterPage />} />
        <Route path="/events/:slug/feedback" element={<FeedbackPage />} />
        <Route path="/events/:slug" element={<EventDetail />} />
        <Route path="/tickets/:registrationId" element={<TicketPage />} />
        <Route path="/dashboard" element={<DashboardIndex />} />
        <Route
          path="/dashboard/registrations"
          element={<ProtectedRoute allowedRole="student"><StudentRegistrations /></ProtectedRoute>}
        />
        <Route
          path="/dashboard/activity"
          element={<ProtectedRoute allowedRole="student"><StudentActivity /></ProtectedRoute>}
        />
        <Route
          path="/dashboard/events"
          element={<ProtectedRoute allowedRole="organizer"><OrganizerEvents /></ProtectedRoute>}
        />
        <Route
          path="/dashboard/events/new"
          element={<ProtectedRoute allowedRole="organizer"><EventFormPage /></ProtectedRoute>}
        />
        <Route
          path="/dashboard/events/:id/edit"
          element={<ProtectedRoute allowedRole="organizer"><EventFormPage /></ProtectedRoute>}
        />
        <Route
          path="/dashboard/events/:id"
          element={<ProtectedRoute allowedRole="organizer"><EventWorkspace /></ProtectedRoute>}
        >
          <Route index element={<WorkspaceOverview />} />
          <Route path="attendees" element={<WorkspaceAttendees />} />
          <Route path="check-in" element={<WorkspaceCheckin />} />
          <Route path="feedback" element={<WorkspaceFeedback />} />
        </Route>
        <Route path="*" element={<PlaceholderPage title="Not found" line="That page doesn't exist yet." />} />
      </Routes>
      {!isDashboard && !isTicket && <Footer />}
    </>
  )
}
