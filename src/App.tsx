import { LegalModal } from './components/LegalModal';
import { Toast } from './components/Toast';
import { StoreProvider, useStore } from './context/StoreContext';
import { ChangelogPage } from './pages/ChangelogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ClientPortalPage } from './pages/ClientPortalPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { InstallGuidePage } from './pages/InstallGuidePage';
import { LandingPage } from './pages/LandingPage';
import { PixPaymentPage } from './pages/PixPaymentPage';
import { AdminPage } from './pages/AdminPage';

function AppRouter() {
  const { route } = useStore();

  return (
    <>
      {route === 'landing' && <LandingPage />}
      {route === 'checkout' && <CheckoutPage />}
      {route === 'pix' && <PixPaymentPage />}
      {route === 'confirmation' && <ConfirmationPage />}
      {route === 'portal' && <ClientPortalPage />}
      {route === 'changelog' && <ChangelogPage />}
      {route === 'install-guide' && <InstallGuidePage />}
      <LegalModal />
      <Toast />
    </>
  );
}

export default function App() {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname.replace(/\/+$/, '');
    if (pathname === '/admin' || window.location.hash === '#admin') {
      return <AdminPage />;
    }
  }

  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
