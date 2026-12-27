import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    const scrollArea = document.getElementById('storefront-scroll');
    if (scrollArea) scrollArea.scrollTop = 0;
  }, [pathname]);
  return null;
}

export default function Layout() {
  return (
    <div className="fixed inset-x-0 top-0 flex h-screen min-h-0 flex-col overflow-hidden" style={{ height: '100dvh' }}>
      <ScrollToTop />
      <Header />
      <div id="storefront-scroll" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
