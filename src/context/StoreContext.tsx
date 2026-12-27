import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PRODUCT_VERSION } from '../data/catalog';
import type {
  AppRoute,
  BuyerInfo,
  LegalDocKey,
  OrderRecord,
  PixPaymentStatus,
} from '../types/app';

const ACTIVE_ORDER_KEY = 'sonaryvo_active_order';

export type StorePaymentMode = 'live' | 'demo' | 'unavailable' | 'loading';

interface StoreContextValue {
  route: AppRoute;
  navigate: (nextRoute: AppRoute, sectionId?: string) => void;
  orders: OrderRecord[];
  activeOrder: OrderRecord | null;
  activeOrderId: string | null;
  loadingOrders: boolean;
  paymentMode: StorePaymentMode;
  createOrder: (
    buyer: BuyerInfo,
  ) => Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }>;
  refreshActiveOrder: () => Promise<OrderRecord | null>;
  updateActiveOrderStatus: (status: PixPaymentStatus) => Promise<void>;
  openOrderPayment: (orderId: string) => void;
  selectOrder: (orderId: string) => void;
  revokeOrderAccess: (
    orderId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  recoverOrders: (
    email: string,
  ) => Promise<{ ok: true; message: string } | { ok: false; error: string }>;
  signOut: () => Promise<void>;
  downloadRelease: () => Promise<void>;
  legalDoc: LegalDocKey | null;
  openLegalDoc: (key: LegalDocKey) => void;
  closeLegalDoc: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const ROUTE_HASH_MAP: Record<AppRoute, string> = {
  landing: '',
  checkout: '#checkout',
  pix: '#pagamento-pix',
  confirmation: '#compra-confirmada',
  portal: '#area-do-cliente',
  changelog: '#atualizacoes',
  'install-guide': '#suporte',
};

function parseHashToRoute(hash: string): { route: AppRoute; sectionId?: string } {
  const clean = hash.replace(/^#/, '');
  if (clean === 'checkout') return { route: 'checkout' };
  if (clean === 'pagamento-pix') return { route: 'pix' };
  if (clean === 'compra-confirmada') return { route: 'confirmation' };
  if (clean === 'area-do-cliente') return { route: 'portal' };
  if (clean === 'atualizacoes') return { route: 'changelog' };
  if (clean === 'suporte') return { route: 'install-guide' };
  if (clean === 'recursos' || clean === 'especificacoes' || clean === 'comprar') {
    return { route: 'landing', sectionId: clean };
  }
  return { route: 'landing' };
}

function uniqueOrders(orders: OrderRecord[]): OrderRecord[] {
  const seen = new Set<string>();
  return orders.filter((order) => {
    if (seen.has(order.id)) return false;
    seen.add(order.id);
    return true;
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => parseHashToRoute(window.location.hash).route);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [paymentMode, setPaymentMode] = useState<StorePaymentMode>('loading');
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { mode?: StorePaymentMode } | null) => {
        if (!active) return;
        if (data && (data.mode === 'live' || data.mode === 'demo' || data.mode === 'unavailable')) {
          setPaymentMode(data.mode);
        } else {
          setPaymentMode('unavailable');
        }
      })
      .catch(() => {
        if (active) setPaymentMode('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch('/api/orders', {
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
        });
        if (!response.ok) throw new Error('Não foi possível consultar os pedidos.');
        const data = (await response.json()) as { orders?: OrderRecord[] };
        const list = Array.isArray(data.orders) ? data.orders : [];
        if (!active) return;
        setOrders(list);

        const params = new URLSearchParams(window.location.search);
        const requested = params.get('pedido');
        const stored = window.localStorage.getItem(ACTIVE_ORDER_KEY);
        const chosen = [requested, stored, list[0]?.id].find(
          (id): id is string => Boolean(id) && list.some((order) => order.id === id),
        );
        setActiveOrderId(chosen || null);

        if (requested) {
          params.delete('pedido');
          const query = params.toString();
          window.history.replaceState(
            null,
            '',
            `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
          );
        }
      } catch {
        if (!active) return;
        setOrders([]);
        setActiveOrderId(null);
      } finally {
        if (active) setLoadingOrders(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (activeOrderId) {
        window.localStorage.setItem(ACTIVE_ORDER_KEY, activeOrderId);
      } else {
        window.localStorage.removeItem(ACTIVE_ORDER_KEY);
      }
    } catch {
      // Ignore storage quota/privacy errors.
    }
  }, [activeOrderId]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string) => {
    setRoute(nextRoute);
    const targetHash = sectionId ? `#${sectionId}` : ROUTE_HASH_MAP[nextRoute];
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname);
    }
    if (sectionId) {
      window.setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashToRoute(window.location.hash);
      setRoute(parsed.route);
      if (parsed.sectionId) {
        window.setTimeout(() => {
          const element = document.getElementById(parsed.sectionId!);
          if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activeOrder = orders.find((order) => order.id === activeOrderId) || null;

  const upsertOrder = useCallback((incoming: OrderRecord) => {
    setOrders((current) => {
      const exists = current.some((order) => order.id === incoming.id);
      const next = exists
        ? current.map((order) => (order.id === incoming.id ? incoming : order))
        : [incoming, ...current];
      return uniqueOrders(next);
    });
  }, []);

  const createOrder = useCallback(
    async (
      buyer: BuyerInfo,
    ): Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }> => {
      try {
        const response = await fetch('/api/payments/pix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(buyer),
        });
        const payload = (await response.json().catch(() => ({}))) as {
          order?: OrderRecord;
          error?: string;
        };
        if (!response.ok || !payload.order) {
          return {
            ok: false,
            error: payload.error || 'Não foi possível gerar a cobrança Pix. Tente novamente.',
          };
        }
        upsertOrder(payload.order);
        setActiveOrderId(payload.order.id);
        if (payload.order.mode === 'live' || payload.order.mode === 'demo') {
          setPaymentMode(payload.order.mode);
        }
        return { ok: true, order: payload.order };
      } catch {
        return {
          ok: false,
          error: 'Erro de conexão com o servidor de pagamentos. Tente novamente.',
        };
      }
    },
    [upsertOrder],
  );

  const refreshActiveOrder = useCallback(async (): Promise<OrderRecord | null> => {
    if (!activeOrderId) return null;
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(activeOrderId)}`, {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { order?: OrderRecord };
      if (!data.order) return null;
      upsertOrder(data.order);
      return data.order;
    } catch {
      return null;
    }
  }, [activeOrderId, upsertOrder]);

  const updateActiveOrderStatus = useCallback(
    async (status: PixPaymentStatus) => {
      if (!activeOrderId) return;
      try {
        const response = await fetch(
          `/api/payments/${encodeURIComponent(activeOrderId)}/status`,
          {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
          },
        );
        if (response.ok) {
          const data = (await response.json()) as { order?: OrderRecord };
          if (data.order) upsertOrder(data.order);
        }
      } catch {
        // Keep the last known state if the demo update fails.
      }
    },
    [activeOrderId, upsertOrder],
  );

  const openOrderPayment = useCallback(
    (orderId: string) => {
      setActiveOrderId(orderId);
      navigate('pix');
    },
    [navigate],
  );

  const selectOrder = useCallback(
    (orderId: string) => {
      if (orders.some((order) => order.id === orderId)) {
        setActiveOrderId(orderId);
      }
    },
    [orders],
  );

  const revokeOrderAccess = useCallback(
    async (orderId: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(orderId)}/revoke-access`,
          {
            method: 'POST',
            credentials: 'same-origin',
          },
        );
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as { error?: string };
          return {
            ok: false,
            error: data.error || 'Não foi possível revogar os acessos deste pedido.',
          };
        }
        setOrders((current) => current.filter((order) => order.id !== orderId));
        if (activeOrderId === orderId) {
          setActiveOrderId(orders.find((order) => order.id !== orderId)?.id || null);
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erro de conexão ao revogar os acessos.' };
      }
    },
    [activeOrderId, orders],
  );

  const recoverOrders = useCallback(
    async (
      email: string,
    ): Promise<{ ok: true; message: string } | { ok: false; error: string }> => {
      try {
        const response = await fetch('/api/orders/recover', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          message?: string;
          error?: string;
        };
        if (!response.ok) {
          return {
            ok: false,
            error: data.error || 'Não foi possível enviar os links de acesso.',
          };
        }
        return {
          ok: true,
          message:
            data.message ||
            'Se houver pedidos para este e-mail, os links de acesso foram enviados.',
        };
      } catch {
        return { ok: false, error: 'Erro de conexão. Tente novamente.' };
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/orders/signout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // The local state is cleared even if the request fails.
    }
    setOrders([]);
    setActiveOrderId(null);
    try {
      window.localStorage.removeItem(ACTIVE_ORDER_KEY);
    } catch {
      // Ignore storage errors.
    }
    navigate('landing');
    showToast('Sessão encerrada.');
  }, [navigate, showToast]);

  const downloadRelease = useCallback(async () => {
    if (!activeOrder) {
      showToast('Nenhum pedido selecionado.');
      return;
    }
    if (activeOrder.status !== 'aprovado') {
      showToast('O download é liberado após a aprovação do pagamento Pix.');
      return;
    }
    try {
      const response = await fetch(`/api/downloads/${encodeURIComponent(activeOrder.id)}`, {
        credentials: 'same-origin',
        headers: { Accept: 'application/octet-stream' },
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        showToast(payload.error || 'Não foi possível baixar o APK.');
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename = match?.[1] || `SONARYVO-${PRODUCT_VERSION.replace(/^v/, '')}.apk`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      showToast(`Download de ${filename} iniciado.`);
    } catch {
      showToast('Falha de conexão ao baixar o APK.');
    }
  }, [activeOrder, showToast]);

  const openLegalDoc = useCallback((key: LegalDocKey) => setLegalDoc(key), []);
  const closeLegalDoc = useCallback(() => setLegalDoc(null), []);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        orders,
        activeOrder,
        activeOrderId,
        loadingOrders,
        paymentMode,
        createOrder,
        refreshActiveOrder,
        updateActiveOrderStatus,
        openOrderPayment,
        selectOrder,
        revokeOrderAccess,
        recoverOrders,
        signOut,
        downloadRelease,
        legalDoc,
        openLegalDoc,
        closeLegalDoc,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore precisa ser usado dentro de StoreProvider.');
  }
  return context;
}
