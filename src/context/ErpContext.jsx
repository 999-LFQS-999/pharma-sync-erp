import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { demoAdapter, apiAdapter, IS_SHOWCASE } from '../repositories/index.js';
import { computeProductSummary } from '../core/fefo.js';
import { useAuth } from './AuthContext.jsx';

const THEME_KEY = 'pharmasync_v2_theme';
const OFFLINE_QUEUE_KEY = 'pharmasync_v2_offline_queue';

const ErpContext = createContext(null);

export function ErpProvider({ children }) {
  const { user } = useAuth();
  const [state, setState] = useState(() =>
    IS_SHOWCASE ? demoAdapter.getState() : apiAdapter.getEmptyFallbackState()
  );
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load initial public catalog or authenticated snapshot in production mode
  useEffect(() => {
    if (IS_SHOWCASE) return;
    let cancelled = false;
    (async () => {
      try {
        if (user) {
          const snap = await apiAdapter.fetchWorkspaceSnapshot();
          if (!cancelled && snap) setState((prev) => ({ ...prev, ...snap }));
        } else {
          const pub = await apiAdapter.fetchPublicCatalog();
          if (!cancelled && pub) {
            setState((prev) => ({
              ...prev,
              products: pub.products || prev.products,
              batches: pub.batches || prev.batches,
              settings: pub.settings || prev.settings,
            }));
          }
        }
      } catch (err) {
        console.error('Error loading production state:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const productSummaries = useMemo(
    () => (state.products || []).map((p) => computeProductSummary(p, state.batches || [])),
    [state.products, state.batches]
  );

  const runDemoMutation = async (fn) => {
    if (!IS_SHOWCASE) {
      throw new Error('Operación requiere conexión al servidor REST en modo producción.');
    }
    const nextState = await fn();
    setState(nextState);
    return nextState;
  };

  const actions = {
    toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
    toggleSimulatedNetwork: () => setIsOnline((prev) => !prev),
    resetDemo: () => {
      const fresh = demoAdapter.resetDemo();
      setOfflineQueue([]);
      setState(fresh);
      return fresh;
    },
    openShift: (openingAmount) => runDemoMutation(() => demoAdapter.openShift({ user, openingAmount })),
    closeShift: (shiftId, declaredCash) =>
      runDemoMutation(() => demoAdapter.closeShift({ user, shiftId, declaredCash })),
    createSale: async ({ items, paymentMethod, customerName, customerNit }) => {
      if (!isOnline) {
        const queued = {
          id: `OFF-${Date.now()}`,
          createdAt: new Date().toISOString(),
          items,
          paymentMethod,
          customerName,
          customerNit,
        };
        setOfflineQueue((prev) => [...prev, queued]);
        return { queued: true, offlineSale: queued };
      }
      const { state: nextState, invoice } = await demoAdapter.createSale({
        user,
        items,
        paymentMethod,
        customerName,
        customerNit,
      });
      setState(nextState);
      return { queued: false, invoice };
    },
    syncOfflineQueue: async () => {
      if (offlineQueue.length === 0) return { synced: 0 };
      let synced = 0;
      const remaining = [];
      for (const q of offlineQueue) {
        try {
          const { state: nextState } = await demoAdapter.createSale({
            user,
            items: q.items,
            paymentMethod: q.paymentMethod,
            customerName: q.customerName,
            customerNit: q.customerNit,
          });
          setState(nextState);
          synced += 1;
        } catch {
          remaining.push(q);
        }
      }
      setOfflineQueue(remaining);
      return { synced, remaining: remaining.length };
    },
    voidInvoice: (invoiceId, reason) => runDemoMutation(() => demoAdapter.voidInvoice({ user, invoiceId, reason })),
    receiveBatch: (payload) => runDemoMutation(() => demoAdapter.receiveBatch({ user, ...payload })),
    receivePurchaseOrder: (orderId) => runDemoMutation(() => demoAdapter.receivePurchaseOrder({ user, orderId })),
    writeOffExpiredBatch: (batchId, reason) =>
      runDemoMutation(() => demoAdapter.writeOffExpiredBatch({ user, batchId, reason })),
    togglePrescriptionFlag: (productId) =>
      runDemoMutation(() => demoAdapter.togglePrescriptionFlag({ user, productId })),
    produceMagistralBatch: (formulaId) =>
      runDemoMutation(() => demoAdapter.produceMagistralBatch({ user, formulaId })),
    updateSettings: (patch) => runDemoMutation(() => demoAdapter.updateSettings({ user, patch })),
  };

  return (
    <ErpContext.Provider
      value={{
        state,
        productSummaries,
        theme,
        isOnline,
        offlineQueue,
        ...actions,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
}

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used within ErpProvider');
  return ctx;
}
