import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { SearchOverlay } from './components/SearchOverlay.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { StoreProvider } from './context/StoreContext.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { RoomAssistantPage } from './pages/RoomAssistantPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <StoreProvider>
          <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#181715]">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/room-assistant" element={<RoomAssistantPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            </main>
            <Footer />
            <CartDrawer />
            <QuickViewModal />
            <SearchOverlay />
            <ToastContainer />
          </div>
        </StoreProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
