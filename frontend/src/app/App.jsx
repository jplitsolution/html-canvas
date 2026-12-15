import { memo, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'
import { lazyWithRetry } from '../utils/lazyWithRetry'
import GlobalErrorBoundary from '../components/common/GlobalErrorBoundary'
import ToastContainer from '../components/common/Toast'
import ScreenReaderAnnouncer from '../components/common/ScreenReaderAnnouncer'
import AuthProvider from '../context/AuthContext'
import RequireAuth from '../components/auth/RequireAuth'
import RequireAdmin from '../components/auth/RequireAdmin'

const LoginPage = lazyWithRetry(() => import('../pages/LoginPage'))
const DashboardPage = lazyWithRetry(() => import('../pages/DashboardPage'))
const MarketsPage = lazyWithRetry(() => import('../pages/MarketsPage'))
const MarketCampaignsPage = lazyWithRetry(() => import('../pages/MarketCampaignsPage'))
const CampaignDetailPage = lazyWithRetry(() => import('../pages/CampaignDetailPage'))
const CampaignBuilder = lazyWithRetry(() => import('../pages/CampaignBuilder'))
const FlowBuilderPage = lazyWithRetry(() => import('../pages/FlowBuilderPage'))
const SubscriptionPage = lazyWithRetry(() => import('../pages/SubscriptionPage'))
const CampaignLogsPage = lazyWithRetry(() => import('../pages/CampaignLogsPage'))
const SessionDetailPage = lazyWithRetry(() => import('../pages/SessionDetailPage'))
const VendorsPage = lazyWithRetry(() => import('../pages/VendorsPage'))
const CallbackDocsPage = lazyWithRetry(() => import('../pages/CallbackDocsPage'))
const PostbacksPage = lazyWithRetry(() => import('../pages/PostbacksPage'))
const PostbackDayLogsPage = lazyWithRetry(() => import('../pages/PostbackDayLogsPage'))
const PostbackDetailPage = lazyWithRetry(() => import('../pages/PostbackDetailPage'))
const ProfilePage = lazyWithRetry(() => import('../pages/ProfilePage'))
const UsersPage = lazyWithRetry(() => import('../pages/UsersPage'))
const CacheManagementPage = lazyWithRetry(() => import('../pages/CacheManagementPage'))

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-canvas">
      <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function Protected({ children }) {
  return <RequireAuth>{children}</RequireAuth>
}

function AdminOnly({ children }) {
  return <RequireAdmin>{children}</RequireAdmin>
}

function PublicFlowRedirect() {
  const { campid, countryCode, operatorCode } = useParams()
  const [searchParams] = useSearchParams()
  const nextParams = new URLSearchParams(searchParams)
  if (campid) nextParams.set('campid', campid)
  if (countryCode && !nextParams.has('country')) nextParams.set('country', countryCode)
  if (operatorCode && !nextParams.has('operator')) nextParams.set('operator', operatorCode)
  return <Navigate to={`/subscription?${nextParams.toString()}`} replace />
}

function App() {
  return (
    <GlobalErrorBoundary name="App">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-accent focus:text-accent-fg focus:rounded-lg">
              Skip to main content
            </a>
            <main id="main-content">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />

                  <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
                  <Route path="/markets" element={<Protected><MarketsPage /></Protected>} />
                  <Route
                    path="/markets/:countryCode/:operatorCode"
                    element={<Protected><MarketCampaignsPage /></Protected>}
                  />
                  <Route
                    path="/markets/:countryCode/:operatorCode/campaigns/:id"
                    element={<Protected><CampaignDetailPage /></Protected>}
                  />
                  <Route
                    path="/markets/:countryCode/:operatorCode/campaigns/:id/edit/:pageType"
                    element={<Protected><CampaignBuilder /></Protected>}
                  />
                  <Route
                    path="/markets/:countryCode/:operatorCode/campaigns/:id/flow"
                    element={<Protected><FlowBuilderPage /></Protected>}
                  />

                  {/* Legacy flat campaign URLs — still work */}
                  <Route path="/campaigns" element={<Navigate to="/markets" replace />} />
                  <Route path="/campaigns/:id" element={<Protected><CampaignDetailPage /></Protected>} />
                  <Route path="/campaigns/:id/edit/:pageType" element={<Protected><CampaignBuilder /></Protected>} />
                  <Route path="/campaigns/:id/flow" element={<Protected><FlowBuilderPage /></Protected>} />

                  <Route path="/analytics" element={<Protected><CampaignLogsPage /></Protected>} />
                  <Route
                    path="/analytics/visits/:visitId"
                    element={<Protected><SessionDetailPage /></Protected>}
                  />
                  <Route path="/vendors" element={<Protected><VendorsPage /></Protected>} />
                  <Route path="/postbacks" element={<Protected><PostbacksPage /></Protected>} />
                  <Route
                    path="/postbacks/day-logs"
                    element={<Protected><PostbackDayLogsPage /></Protected>}
                  />
                  <Route
                    path="/postbacks/:postbackId"
                    element={<Protected><PostbackDetailPage /></Protected>}
                  />
                  <Route path="/docs/callbacks" element={<Protected><CallbackDocsPage /></Protected>} />
                  <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
                  <Route path="/users" element={<AdminOnly><UsersPage /></AdminOnly>} />
                  <Route path="/admin/cache" element={<AdminOnly><CacheManagementPage /></AdminOnly>} />
                  <Route path="/cache" element={<Navigate to="/admin/cache" replace />} />
                  <Route path="/flow/:campid" element={<PublicFlowRedirect />} />
                  <Route path="/flow/:countryCode/:operatorCode/:campid" element={<PublicFlowRedirect />} />
                  <Route path="/subscription" element={<SubscriptionPage />} />
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </main>
            <ToastContainer />
            <ScreenReaderAnnouncer />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </GlobalErrorBoundary>
  )
}

export default memo(App)
