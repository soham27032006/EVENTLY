import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from '@figma/astraui'
import { AuthProvider } from './context/AuthContext'
import { EventsProvider } from './context/EventsContext'
import { RegistrationsProvider } from './context/RegistrationsContext'
import { CheckInsProvider } from './context/CheckInsContext'
import { CertificatesProvider } from './context/CertificatesContext'
import { SubscriptionProvider } from './context/SubscriptionContext'
import ProtectedRoute from './components/ProtectedRoute'
import OrgRoute from './components/OrgRoute'
import Layout from './components/Layout'
import RoleHome from './components/RoleHome'
import Landing from './pages/Landing'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
import Register from './pages/Register'
import Login from './pages/Login'
import StudentLogin from './pages/StudentLogin'
import OrganiserLogin from './pages/OrganiserLogin'
import Registrations from './pages/Registrations'
import Activity from './pages/Activity'
import OrgDashboard from './pages/OrgDashboard'
import OrgCreateEvent from './pages/OrgCreateEvent'
import OrgManageEvent from './pages/OrgManageEvent'
import OrgCheckIn from './pages/OrgCheckIn'
import Settings from './pages/Settings'
import Verify from './pages/Verify'
import Passport from './pages/Passport'
import Pricing from './pages/Pricing'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <EventsProvider>
          <RegistrationsProvider>
            <CheckInsProvider>
            <CertificatesProvider>
            <SubscriptionProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/login/student" element={<StudentLogin />} />
                <Route path="/login/organiser" element={<OrganiserLogin />} />
                <Route path="/verify" element={<Verify />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route
                  path="/*"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <Routes>
                          <Route path="/" element={<RoleHome />} />
                          <Route path="/events" element={<Events />} />
                          <Route path="/events/:slug" element={<EventDetail />} />
                          <Route path="/events/:slug/register" element={<Register />} />
                          <Route path="/registrations" element={<Registrations />} />
                          <Route path="/activity" element={<Activity />} />
                          <Route path="/passport" element={<Passport />} />
                          <Route path="/settings" element={<Settings />} />
                          <Route path="/org/events/create" element={<OrgRoute><OrgCreateEvent /></OrgRoute>} />
                          <Route path="/org/events/:id/edit" element={<OrgRoute><OrgCreateEvent /></OrgRoute>} />
                          <Route path="/org/events/:id/manage" element={<OrgRoute><OrgManageEvent /></OrgRoute>} />
                          <Route path="/org/events/:id/check-in" element={<OrgRoute><OrgCheckIn /></OrgRoute>} />
                          <Route path="/org/check-in" element={<OrgRoute><OrgCheckIn /></OrgRoute>} />
                          <Route path="/org/events" element={<OrgRoute><OrgDashboard /></OrgRoute>} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Layout>
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </BrowserRouter>
            </SubscriptionProvider>
            </CertificatesProvider>
            </CheckInsProvider>
          </RegistrationsProvider>
        </EventsProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
