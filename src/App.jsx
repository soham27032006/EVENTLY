import { lazy, Suspense } from 'react'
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
import RouteFallback from './components/RouteFallback'

// Pages are split into their own chunks and loaded on first visit.
const Events = lazy(() => import('./pages/Events'))
const EventDetail = lazy(() => import('./pages/EventDetail'))
const Register = lazy(() => import('./pages/Register'))
const Login = lazy(() => import('./pages/Login'))
const StudentLogin = lazy(() => import('./pages/StudentLogin'))
const OrganiserLogin = lazy(() => import('./pages/OrganiserLogin'))
const Registrations = lazy(() => import('./pages/Registrations'))
const Activity = lazy(() => import('./pages/Activity'))
const OrgDashboard = lazy(() => import('./pages/OrgDashboard'))
const OrgCreateEvent = lazy(() => import('./pages/OrgCreateEvent'))
const OrgManageEvent = lazy(() => import('./pages/OrgManageEvent'))
const OrgCheckIn = lazy(() => import('./pages/OrgCheckIn'))
const Settings = lazy(() => import('./pages/Settings'))
const Verify = lazy(() => import('./pages/Verify'))
const Passport = lazy(() => import('./pages/Passport'))
const Pricing = lazy(() => import('./pages/Pricing'))
const NotFound = lazy(() => import('./pages/NotFound'))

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
              <Suspense fallback={<RouteFallback />}>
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
                        {/* Inner boundary keeps the sidebar on screen while a page chunk loads. */}
                        <Suspense fallback={<RouteFallback />}>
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
                        </Suspense>
                      </Layout>
                    </ProtectedRoute>
                  }
                />
              </Routes>
              </Suspense>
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
