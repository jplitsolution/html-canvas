import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { authApi } from '../services/api/auth.api.js';
import { getAuthToken } from '../services/api/client.js';
import { useStore } from '../store/useStore.js';
import { ToastContainer } from '../shared/components/ToastContainer.jsx';
import AdminLayout from '../shared/components/AdminLayout.jsx';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { DashboardPage } from '../features/dashboard/DashboardPage.jsx';
import { MarketsPage } from '../features/markets/MarketsPage.jsx';
import { MarketCampaignsPage } from '../features/markets/MarketCampaignsPage.jsx';
import { CampaignsListPage } from '../features/campaigns/CampaignsListPage.jsx';
import { CampaignDetailPage } from '../features/campaigns/CampaignDetailPage.jsx';
import { FlowBuilderPage } from '../features/flow-builder/FlowBuilderPage.jsx';
import { PageEditorPage } from '../features/page-editor/PageEditorPage.jsx';
import { VendorsPage } from '../features/vendors/VendorsPage.jsx';
import { CampaignLogsPage } from '../features/analytics/CampaignLogsPage.jsx';
import { PostbacksPage } from '../features/postbacks/PostbacksPage.jsx';
import { SubscriptionPage } from '../public-runtime/SubscriptionPage.jsx';

function RequireAuth({ children }) {
  const { user, authChecked, setUser } = useStore();
  const token = getAuthToken();

  useEffect(() => {
    if (!authChecked) {
      if (!token) {
        setUser(null);
      } else {
        authApi
          .me()
          .then((u) => setUser(u))
          .catch(() => setUser(null));
      }
    }
  }, [authChecked, token, setUser]);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base text-sm text-fg-muted">
        Loading session...
      </div>
    );
  }

  if (!user && !getAuthToken()) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function ModulePlaceholder({ title, description }) {
  return (
    <AdminLayout>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-header-title">{title}</h1>
          <p className="page-header-description">{description}</p>
        </div>
        <div className="surface-card p-8 text-sm text-fg-muted">
          UI shell ready — we will wire this module step-by-step after the core flows are tested.
        </div>
      </div>
    </AdminLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/flow/:campid" element={<SubscriptionPage />} />

        <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="/markets" element={<RequireAuth><MarketsPage /></RequireAuth>} />
        <Route path="/markets/:countryCode/:operatorCode" element={<RequireAuth><MarketCampaignsPage /></RequireAuth>} />
        <Route path="/markets/:countryCode/:operatorCode/campaigns/:id" element={<RequireAuth><CampaignDetailPage /></RequireAuth>} />
        <Route path="/markets/:countryCode/:operatorCode/campaigns/:id/flow" element={<RequireAuth><FlowBuilderPage /></RequireAuth>} />
        <Route path="/markets/:countryCode/:operatorCode/campaigns/:id/edit/:pageType" element={<RequireAuth><PageEditorPage /></RequireAuth>} />

        <Route path="/campaigns" element={<RequireAuth><CampaignsListPage /></RequireAuth>} />
        <Route path="/campaigns/:id" element={<RequireAuth><CampaignDetailPage /></RequireAuth>} />
        <Route path="/campaigns/:id/flow" element={<RequireAuth><FlowBuilderPage /></RequireAuth>} />
        <Route path="/campaigns/:id/edit/:pageType" element={<RequireAuth><PageEditorPage /></RequireAuth>} />

        <Route path="/vendors" element={<RequireAuth><VendorsPage /></RequireAuth>} />
        <Route path="/analytics" element={<RequireAuth><CampaignLogsPage /></RequireAuth>} />
        <Route path="/postbacks" element={<RequireAuth><PostbacksPage /></RequireAuth>} />

        <Route
          path="/docs/callbacks"
          element={
            <RequireAuth>
              <ModulePlaceholder title="Callbacks" description="Operator billing callback & vendor postback integration docs" />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ModulePlaceholder title="Profile" description="Account details and password settings" />
            </RequireAuth>
          }
        />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
