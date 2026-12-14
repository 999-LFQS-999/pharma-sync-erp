import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ShowcaseLanding from './pages/ShowcaseLanding.jsx';
import PublicCatalogPage from './pages/PublicCatalogPage.jsx';
import ArchitecturePage from './pages/ArchitecturePage.jsx';
import LoginPage from './pages/LoginPage.jsx';

const AdminWorkspace = lazy(() => import('./workspaces/AdminWorkspace.jsx'));
const PosWorkspace = lazy(() => import('./workspaces/PosWorkspace.jsx'));
const BillingWorkspace = lazy(() => import('./workspaces/BillingWorkspace.jsx'));
const PharmacyWorkspace = lazy(() => import('./workspaces/PharmacyWorkspace.jsx'));
const WarehouseWorkspace = lazy(() => import('./workspaces/WarehouseWorkspace.jsx'));
const AccountingWorkspace = lazy(() => import('./workspaces/AccountingWorkspace.jsx'));

function WorkspaceFallback() {
  return (
    <div className="ps-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px' }}>
      <div className="ps-card" style={{ fontWeight: 600 }}>Cargando módulo independiente del workspace...</div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<WorkspaceFallback />}>
        <Routes>
          <Route path="/" element={<ShowcaseLanding />} />
          <Route path="/catalogo" element={<PublicCatalogPage />} />
          <Route path="/arquitectura" element={<ArchitecturePage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute workspace="/admin">
                <AdminWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pos"
            element={
              <ProtectedRoute workspace="/pos">
                <PosWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/facturacion"
            element={
              <ProtectedRoute workspace="/facturacion">
                <BillingWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmacia"
            element={
              <ProtectedRoute workspace="/farmacia">
                <PharmacyWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/almacen"
            element={
              <ProtectedRoute workspace="/almacen">
                <WarehouseWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contabilidad"
            element={
              <ProtectedRoute workspace="/contabilidad">
                <AccountingWorkspace />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
