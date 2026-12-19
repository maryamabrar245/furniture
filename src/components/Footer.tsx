import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { subscribeNewsletter } from '../lib/firestoreService.ts';
import { useStore } from '../context/StoreContext.tsx';

export const Footer: React.FC = () => {
  const { addToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      addToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await subscribeNewsletter(trimmed);
      setEmail('');
      addToast('Welcome to the MAISONÉ Private Journal.', 'success');
    } catch {
      addToast('Thank you — your subscription request has been noted.', 'info');
      setEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#181715] text-[#F7F4EF] border-t border-[#2E2B27]">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-[#2E2B27]">
          <div className="md:col-span-4 space-y-4">
            <span className="font-editorial text-3xl tracking-[0.18em] block">MAISONÉ</span>
            <p className="text-sm text-[#B8B2A7] leading-relaxed max-w-sm">
              Architectural furniture and tactile objects crafted from Roman travertine, Belgian wool bouclé, and sustainably harvested oak.
            </p>
            <p className="text-xs text-[#9A744B] tracking-wider uppercase pt-2">
              Paris · Milan · New York · Tokyo
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.15em] text-[#9A744B]">Catalogue</h4>
            <ul className="space-y-2.5 text-sm text-[#D6D0C5]">
              <li><Link to="/shop" className="hover:text-white transition-colors">All Pieces</Link></li>
              <li><Link to="/shop?category=Sofas+%26+Sectionals" className="hover:text-white transition-colors">Sofas & Sectionals</Link></li>
              <li><Link to="/shop?category=Chairs+%26+Loungers" className="hover:text-white transition-colors">Chairs & Loungers</Link></li>
              <li><Link to="/shop?category=Tables+%26+Consoles" className="hover:text-white transition-colors">Tables & Consoles</Link></li>
              <li><Link to="/shop?category=Lighting" className="hover:text-white transition-colors">Lighting</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.15em] text-[#9A744B]">Atelier</h4>
            <ul className="space-y-2.5 text-sm text-[#D6D0C5]">
              <li><Link to="/about" className="hover:text-white transition-colors">Brand Story</Link></li>
              <li><Link to="/room-assistant" className="hover:text-white transition-colors">AI Room Stylist</Link></li>
              <li><Link to="/compare" className="hover:text-white transition-colors">Compare Pieces</Link></li>
              <li><Link to="/account" className="hover:text-white transition-colors">Client Account</Link></li>
              <li><Link to="/cart" className="hover:text-white transition-colors">Shopping Bag</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <h4 className="text-xs uppercase tracking-[0.15em] text-[#9A744B]">Private Journal</h4>
            <p className="text-sm text-[#B8B2A7] leading-relaxed">
              Receive seasonal collection monographs, private salon invitations, and architectural material notes.
            </p>
            <form onSubmit={handleSubscribe} className="flex border-b border-[#4A453F] focus-within:border-[#9A744B] transition-colors pb-1">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Newsletter Email"
                className="w-full bg-transparent text-sm text-[#F7F4EF] placeholder-[#7C766D] focus:outline-none py-2"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe"
                className="px-3 text-[#F7F4EF] hover:text-[#9A744B] transition-colors disabled:opacity-50"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8D867C]">
          <p>© {new Date().getFullYear()} MAISONÉ Maison d’Architecture. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>White-Glove Global Delivery</span>
            <span aria-hidden="true">·</span>
            <span>Complimentary Material Swatches</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
