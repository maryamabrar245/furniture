import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, LogOut, MapPin, Package, Plus, Shield, Trash2, User as UserIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { fetchUserOrders, updateUserAddressesAndInfo } from '../lib/firestoreService.ts';
import type { Order, SavedAddress } from '../types/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';

type AccountTab = 'profile' | 'orders' | 'addresses' | 'wishlist';

export const AccountPage: React.FC = () => {
  const {
    user,
    authReady,
    profile,
    isAdmin,
    loginWithGoogle,
    logout,
    refreshProfile,
    products,
    wishlistIds,
    addToast,
  } = useStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as AccountTab) || 'profile';
  const [tab, setTab] = useState<AccountTab>(initialTab);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newLabel, setNewLabel] = useState('Residence');
  const [newLine1, setNewLine1] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPostal, setNewPostal] = useState('');
  const [newCountry, setNewCountry] = useState('United States');

  useEffect(() => {
    const paramTab = searchParams.get('tab') as AccountTab | null;
    if (paramTab && ['profile', 'orders', 'addresses', 'wishlist'].includes(paramTab)) {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    fetchUserOrders(user.uid)
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [user]);

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds],
  );

  const handleTabChange = (next: AccountTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setSavingProfile(true);
    try {
      await updateUserAddressesAndInfo(user.uid, {
        displayName: displayName.trim() || profile.displayName,
        phone: phone.trim(),
        savedAddresses: profile.savedAddresses || [],
      });
      await refreshProfile();
      addToast('Client profile updated.', 'success');
    } catch {
      addToast('Unable to save profile updates.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    if (!newLine1.trim() || !newCity.trim() || !newPostal.trim()) {
      addToast('Please fill in street, city, and postal code.', 'error');
      return;
    }
    const existing = profile.savedAddresses || [];
    if (existing.length >= 5) {
      addToast('Maximum of 5 saved addresses reached.', 'info');
      return;
    }
    const added: SavedAddress = {
      id: `addr_${Date.now()}`,
      label: newLabel.trim() || 'Residence',
      recipient: profile.displayName,
      line1: newLine1.trim(),
      city: newCity.trim(),
      postalCode: newPostal.trim(),
      country: newCountry.trim() || 'United States',
      isDefault: existing.length === 0,
    };
    try {
      await updateUserAddressesAndInfo(user.uid, {
        displayName: profile.displayName,
        phone: profile.phone,
        savedAddresses: [...existing, added],
      });
      await refreshProfile();
      setNewLine1('');
      setNewCity('');
      setNewPostal('');
      addToast('Delivery address saved.', 'success');
    } catch {
      addToast('Could not save address.', 'error');
    }
  };

  const handleDeleteAddress = async (addrId: string) => {
    if (!user || !profile) return;
    const filtered = (profile.savedAddresses || []).filter((a) => a.id !== addrId);
    try {
      await updateUserAddressesAndInfo(user.uid, {
        displayName: profile.displayName,
        phone: profile.phone,
        savedAddresses: filtered,
      });
      await refreshProfile();
      addToast('Address removed.', 'info');
    } catch {
      addToast('Could not remove address.', 'error');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF] min-h-screen"
    >
      <div className="border-b border-[#E5DFD5] bg-[#EFEAE1]/60">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Private Client Portal</p>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715]">
              {user ? `Welcome, ${profile?.displayName || user.displayName || 'Collector'}` : 'Client Account'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="px-4 py-2.5 bg-[#9A744B] text-white text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:bg-[#7A5A37] transition-colors"
              >
                <Shield className="w-3.5 h-3.5" /> Admin Dashboard
              </Link>
            )}
            {user && (
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2.5 border border-[#181715] text-[#181715] text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:bg-[#181715] hover:text-[#F7F4EF] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-10">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E5DFD5] pb-5 mb-8">
          {(
            [
              { id: 'profile', label: 'Profile', icon: UserIcon },
              { id: 'orders', label: 'Order History', icon: Package },
              { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
              { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`px-4 py-2.5 text-xs uppercase tracking-[0.13em] inline-flex items-center gap-2 border transition-colors ${
                  tab === item.id
                    ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                    : 'bg-white border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Wishlist Tab works even before login via localStorage + syncs on login */}
        {tab === 'wishlist' ? (
          wishlistProducts.length === 0 ? (
            <div className="bg-white border border-[#E5DFD5] p-12 text-center space-y-4">
              <h2 className="font-editorial text-3xl text-[#181715]">Your Wishlist is Empty</h2>
              <p className="text-sm text-[#57534E]">Save furniture pieces while browsing to revisit finishes and dimensions later.</p>
              <Link
                to="/shop"
                className="inline-block px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )
        ) : !authReady ? (
          <div className="p-12 text-center text-sm text-[#57534E]">Verifying session...</div>
        ) : !user ? (
          <div className="max-w-lg mx-auto bg-white border border-[#E5DFD5] p-8 sm:p-10 text-center space-y-5">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B]">Client Authentication</p>
            <h2 className="font-editorial text-3xl text-[#181715]">Sign In or Register</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Access your MAISONÉ client profile, track white-glove deliveries, sync your wishlist across devices, and manage saved shipping addresses.
            </p>
            <button
              type="button"
              onClick={loginWithGoogle}
              className="w-full py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] hover:bg-[#9A744B] transition-colors"
            >
              Continue with Google Account
            </button>
          </div>
        ) : tab === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="max-w-xl bg-white border border-[#E5DFD5] p-8 space-y-5">
            <h2 className="font-editorial text-3xl text-[#181715] border-b border-[#E5DFD5] pb-3">
              Client Details
            </h2>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Email Address</label>
              <input
                type="email"
                disabled
                value={user.email || ''}
                className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#EFEAE1] text-sm text-[#57534E]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Full Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 234 5678"
                className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-7 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] hover:bg-[#9A744B] transition-colors"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        ) : tab === 'orders' ? (
          loadingOrders ? (
            <div className="p-8 bg-white border border-[#E5DFD5] text-sm text-[#57534E]">Loading order history...</div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#E5DFD5] p-10 text-center space-y-4">
              <h2 className="font-editorial text-3xl text-[#181715]">No Orders Yet</h2>
              <p className="text-sm text-[#57534E]">When you acquire pieces from MAISONÉ, your invoices and delivery milestones appear here.</p>
              <Link
                to="/shop"
                className="inline-block px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="bg-white border border-[#E5DFD5] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD5] pb-3">
                    <div>
                      <span className="font-mono text-sm font-medium text-[#181715]">{order.orderNumber}</span>
                      <span className="text-xs text-[#57534E] ml-3 capitalize">
                        Status: <strong className="text-[#9A744B]">{order.orderStatus.replace('_', ' ')}</strong>
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-base font-medium text-[#181715]">
                      ${order.total.toLocaleString()}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-sm text-[#57534E]">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between">
                        <span>{item.name} ({item.colorName}) × {item.quantity}</span>
                        <span className="font-mono tabular-nums">${(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              {(profile?.savedAddresses || []).length === 0 ? (
                <div className="bg-white border border-[#E5DFD5] p-8 text-sm text-[#57534E]">
                  No saved addresses yet. Add a delivery address using the form.
                </div>
              ) : (
                (profile?.savedAddresses || []).map((addr) => (
                  <div key={addr.id} className="bg-white border border-[#E5DFD5] p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1 text-sm">
                      <p className="text-xs uppercase tracking-wider text-[#9A744B]">{addr.label}</p>
                      <p className="font-medium text-[#181715]">{addr.recipient}</p>
                      <p className="text-[#57534E]">{addr.line1}</p>
                      <p className="text-[#57534E]">
                        {addr.city}, {addr.postalCode} · {addr.country}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label="Remove address"
                      className="text-[#8D867C] hover:text-[#181715] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddAddress} className="lg:col-span-5 bg-white border border-[#E5DFD5] p-6 space-y-4 self-start">
              <h3 className="font-editorial text-2xl text-[#181715]">Add New Address</h3>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Label (e.g., Residence, Studio)"
                className="w-full px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
              />
              <input
                type="text"
                required
                value={newLine1}
                onChange={(e) => setNewLine1(e.target.value)}
                placeholder="Street Address"
                className="w-full px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
                />
                <input
                  type="text"
                  required
                  value={newPostal}
                  onChange={(e) => setNewPostal(e.target.value)}
                  placeholder="Postal Code"
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
                />
              </div>
              <input
                type="text"
                required
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value)}
                placeholder="Country"
                className="w-full px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 hover:bg-[#9A744B] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Save Address
              </button>
            </form>
          </div>
        )}
      </div>
    </motion.div>
  );
};
