import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_DEVICES,
  INITIAL_ORDER,
  PRODUCT_PRICE_BRL,
  PRODUCT_SIZE,
  PRODUCT_VERSION,
} from '../data/catalog';
import type {
  AppRoute,
  BuyerInfo,
  LegalDocKey,
  LinkedDevice,
  OrderRecord,
  PixPaymentStatus,
} from '../types/app';

const STORAGE_KEY = 'sonaryvo_store_v1';

interface PersistedState {
  orders: OrderRecord[];
  activeOrderId: string;
  devices: LinkedDevice[];
  isSignedIn: boolean;
  accountEmail: string;
}

function formatTodayBR(): string {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
}

function formatNowBR(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${formatTodayBR()} ${hh}:${mm}`;
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.orders) && parsed.orders.length > 0) {
        return {
          orders: parsed.orders,
          activeOrderId: parsed.activeOrderId || parsed.orders[0].id,
          devices: Array.isArray(parsed.devices) ? parsed.devices : INITIAL_DEVICES,
          isSignedIn: typeof parsed.isSignedIn === 'boolean' ? parsed.isSignedIn : true,
          accountEmail: parsed.accountEmail || parsed.orders[0].buyer.email,
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or corrupted
  }
  return {
    orders: [INITIAL_ORDER],
    activeOrderId: INITIAL_ORDER.id,
    devices: INITIAL_DEVICES,
    isSignedIn: true,
    accountEmail: INITIAL_ORDER.buyer.email,
  };
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (nextRoute: AppRoute, sectionId?: string) => void;
  orders: OrderRecord[];
  activeOrder: OrderRecord;
  devices: LinkedDevice[];
  isSignedIn: boolean;
  accountEmail: string;
  paymentMode: 'live' | 'demo';
  createOrder: (buyer: BuyerInfo) => Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }>;
  refreshActiveOrder: () => Promise<OrderRecord | null>;
  updateActiveOrderStatus: (status: PixPaymentStatus) => Promise<void>;
  openOrderPayment: (orderId: string) => void;
  unlinkDevice: (deviceId: string) => void;
  linkSampleDevice: () => void;
  signOut: () => void;
  signIn: (email: string) => void;
  legalDoc: LegalDocKey | null;
  openLegalDoc: (key: LegalDocKey) => void;
  closeLegalDoc: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  downloadReleaseReceipt: (version?: string, apkFilename?: string) => Promise<void>;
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [route, setRoute] = useState<AppRoute>(() => parseHashToRoute(window.location.hash).route);
  const [paymentMode, setPaymentMode] = useState<'live' | 'demo'>('demo');
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Order access bearer tokens stay strictly in memory (never stored in localStorage)
  const orderTokensRef = useRef<Record<string, string>>({});

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [state]);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mode?: 'live' | 'demo' } | null) => {
        if (active && data && (data.mode === 'live' || data.mode === 'demo')) {
          setPaymentMode(data.mode);
        }
      })
      .catch(() => {
        // Keep demo fallback silently if API config isn't reachable
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string) => {
    setRoute(nextRoute);
    const targetHash = sectionId ? `#${sectionId}` : ROUTE_HASH_MAP[nextRoute];
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname);
    }

    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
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
          const el = document.getElementById(parsed.sectionId!);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activeOrder =
    state.orders.find((o) => o.id === state.activeOrderId) || state.orders[0] || INITIAL_ORDER;

  const upsertOrder = useCallback((incoming: OrderRecord, setActive = false) => {
    setState((prev) => {
      const exists = prev.orders.some((o) => o.id === incoming.id);
      const nextOrders = exists
        ? prev.orders.map((o) => (o.id === incoming.id ? incoming : o))
        : [incoming, ...prev.orders];
      return {
        ...prev,
        orders: nextOrders,
        activeOrderId: setActive ? incoming.id : prev.activeOrderId,
        isSignedIn: true,
        accountEmail: incoming.buyer.email || prev.accountEmail,
      };
    });
  }, []);

  const createOrder = useCallback(
    async (
      buyer: BuyerInfo
    ): Promise<{ ok: true; order: OrderRecord } | { ok: false; error: string }> => {
      try {
        const response = await fetch('/api/payments/pix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buyer),
        });

        const payload = (await response.json()) as {
          order?: OrderRecord;
          orderToken?: string;
          error?: string;
        };

        if (!response.ok || !payload.order || !payload.orderToken) {
          return {
            ok: false,
            error: payload.error || 'Não foi possível gerar a cobrança Pix. Tente novamente.',
          };
        }

        orderTokensRef.current[payload.order.id] = payload.orderToken;
        if (payload.order.mode) {
          setPaymentMode(payload.order.mode);
        }
        upsertOrder(payload.order, true);
        return { ok: true, order: payload.order };
      } catch {
        return {
          ok: false,
          error: 'Erro de conexão com o servidor de pagamentos. Tente novamente.',
        };
      }
    },
    [upsertOrder]
  );

  const refreshActiveOrder = useCallback(async (): Promise<OrderRecord | null> => {
    const orderId = state.activeOrderId;
    const token = orderTokensRef.current[orderId];
    if (!token) return null;

    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { order?: OrderRecord };
      if (!data.order) return null;
      upsertOrder(data.order);
      return data.order;
    } catch {
      return null;
    }
  }, [state.activeOrderId, upsertOrder]);

  const updateActiveOrderStatus = useCallback(
    async (status: PixPaymentStatus) => {
      const orderId = state.activeOrderId;
      const token = orderTokensRef.current[orderId];

      if (token && paymentMode === 'demo') {
        try {
          const response = await fetch(`/api/payments/${encodeURIComponent(orderId)}/status`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status }),
          });
          if (response.ok) {
            const data = (await response.json()) as { order?: OrderRecord };
            if (data.order) {
              upsertOrder(data.order);
              return;
            }
          }
        } catch {
          // Fall through to local update only in demo mode
        }
      }

      if (paymentMode === 'demo') {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((order) =>
            order.id === prev.activeOrderId
              ? {
                  ...order,
                  status,
                  expiresAt: status === 'pendente' ? Date.now() + 15 * 60 * 1000 : order.expiresAt,
                }
              : order
          ),
        }));
      }
    },
    [paymentMode, state.activeOrderId, upsertOrder]
  );

  const openOrderPayment = useCallback(
    (orderId: string) => {
      setState((prev) => ({ ...prev, activeOrderId: orderId }));
      navigate('pix');
    },
    [navigate]
  );

  const unlinkDevice = useCallback(
    (deviceId: string) => {
      setState((prev) => ({
        ...prev,
        devices: prev.devices.filter((d) => d.id !== deviceId),
      }));
      showToast('Aparelho desvinculado com sucesso.');
    },
    [showToast]
  );

  const linkSampleDevice = useCallback(() => {
    const newDevice: LinkedDevice = {
      id: `dev-${Date.now()}`,
      name: 'Samsung Galaxy S24',
      os: 'Android 15',
      abi: 'arm64-v8a',
      lastCheck: formatNowBR(),
    };
    setState((prev) => ({
      ...prev,
      devices: [newDevice],
    }));
    showToast('Novo aparelho vinculado à chave de licença.');
  }, [showToast]);

  const signOut = useCallback(() => {
    orderTokensRef.current = {};
    setState((prev) => ({ ...prev, isSignedIn: false }));
    navigate('landing');
    showToast('Sessão encerrada.');
  }, [navigate, showToast]);

  const signIn = useCallback(
    (email: string) => {
      setState((prev) => ({
        ...prev,
        isSignedIn: true,
        accountEmail: email.trim() || prev.accountEmail,
      }));
      showToast('Acesso restaurado na Área do cliente.');
    },
    [showToast]
  );

  const openLegalDoc = useCallback((key: LegalDocKey) => setLegalDoc(key), []);
  const closeLegalDoc = useCallback(() => setLegalDoc(null), []);

  const downloadReleaseReceipt = useCallback(
    async (version = PRODUCT_VERSION, apkFilename = 'sonaryvo-v0.4.0-arm64.apk') => {
      const token = orderTokensRef.current[activeOrder.id];

      if (token && activeOrder.status === 'aprovado') {
        try {
          const response = await fetch(`/api/downloads/${encodeURIComponent(activeOrder.id)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (response.ok) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `${apkFilename.replace('.apk', '')}-manifesto.txt`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            URL.revokeObjectURL(url);
            showToast(`Download do pacote ${version} liberado pelo servidor.`);
            return;
          }
        } catch {
          // Fall through to client fallback only in demo mode
        }
      }

      if (activeOrder.mode === 'live' && activeOrder.status !== 'aprovado') {
        showToast('O download é liberado após a aprovação do pagamento Pix.');
        return;
      }

      const content = [
        'SONARYVO — ML Apps Software Independente',
        '============================================',
        `Arquivo de referência: ${apkFilename}`,
        `Versão: ${version} (ABI arm64-v8a)`,
        `Pedido: ${activeOrder.id}`,
        `Titular: ${activeOrder.buyer.name} <${activeOrder.buyer.email}>`,
        `Valor: R$ ${PRODUCT_PRICE_BRL.toFixed(2)}`,
        `Chave de licença: ${activeOrder.licenseKey}`,
        `Tamanho: ${PRODUCT_SIZE}`,
        `Emitido em: ${formatNowBR()}`,
        '',
        'Nota do modo demonstração:',
        'Configure MERCADO_PAGO_ACCESS_TOKEN no servidor para ativar cobranças Pix reais.',
      ].join('\n');

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${apkFilename.replace('.apk', '')}-manifesto.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      showToast(`Download do pacote ${version} iniciado.`);
    },
    [activeOrder, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        orders: state.orders,
        activeOrder,
        devices: state.devices,
        isSignedIn: state.isSignedIn,
        accountEmail: state.accountEmail,
        paymentMode,
        createOrder,
        refreshActiveOrder,
        updateActiveOrderStatus,
        openOrderPayment,
        unlinkDevice,
        linkSampleDevice,
        signOut,
        signIn,
        legalDoc,
        openLegalDoc,
        closeLegalDoc,
        toastMessage,
        showToast,
        downloadReleaseReceipt,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore deve ser usado dentro de StoreProvider.');
  return ctx;
}
