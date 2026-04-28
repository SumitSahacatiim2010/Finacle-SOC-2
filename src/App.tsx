import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { Layout } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Ingestion from './pages/Ingestion';
import Review from './pages/Review';
import Controls from './pages/Controls';
import Gaps from './pages/Gaps';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Audit from './pages/Audit';
import Assets from './pages/Assets';
import Policies from './pages/Policies';
import Risks from './pages/Risks';
import Monitoring from './pages/Monitoring';
import { Loader2 } from 'lucide-react';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route 
            path="/" 
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="ingestion" element={<Ingestion />} />
            <Route path="review" element={<Review />} />
            <Route path="controls" element={<Controls />} />
            <Route path="gaps" element={<Gaps />} />
            <Route path="audit" element={<Audit />} />
            <Route path="assets" element={<Assets />} />
            <Route path="policies" element={<Policies />} />
            <Route path="risks" element={<Risks />} />
            <Route path="monitoring" element={<Monitoring />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
