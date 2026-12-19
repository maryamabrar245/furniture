import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { createCustomerOrder, updateUserAddressesAndInfo, validateCouponCode } from '../lib/firestoreService.ts';
import type { Order, PaymentMethod } from '../types/index.ts';

export const CheckoutPage: React.FC = () => {
  const { cart, cartSubtotal, clearCart, user, profile, loginWithGoogle, addToast, refreshProfile } = useStore();
  const location = useLocation();
  const routeState = (location.state || {}) as { couponCode?: string; discountAmount?: number };

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [saveAddress, setSaveAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('stripe_card');
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvc, setCardCvc] = useState('424');

  const [couponCode, setCouponCode] = useState(routeState.couponCode || '');
  const [discountAmount, setDiscountAmount] = useState(routeState.discountAmount || 0);

  const [processing, setProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [paymentModeLabel, setPaymentModeLabel] = useState('');

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
    if (profile?.savedAddresses?.length) {
      const def = profile.savedAddresses.find((a) => a.isDefault) || profile.savedAddresses[0];
      setLine1((prev) => prev || def.line1);
      setLine2((prev) => prev || def.line2 || '');
      setCity((prev) => prev || def.city);
      setPostalCode((prev) => prev || def.postalCode);
      setCountry((prev) => prev || def.country);
      setPhone((prev) => prev || profile.phone || '');
    }
  }, [user, profile]);

  const shippingCost = cartSubtotal === 0 ? 0 : cartSubtotal >= 3000 ? 0 : 195;
  const total = Math.max(0, cartSubtotal - discountAmount + shippingCost);

  const handleApplyCouponInline = async () => {
    const c = await validateCouponCode(couponCode);
    if (!c) {
      addToast('Invalid coupon code.', 'error');
      return;
    }
    if (cartSubtotal < c.minOrderAmount) {
      addToast(`Requires minimum subtotal of $${c.minOrderAmount.toLocaleString()}.`, 'info');
      return;
    }
    setDiscountAmount(Math.round((cartSubtotal * c.discountPercent) / 100));
    addToast(`Applied ${c.code} (${c.discountPercent}% off).`, 'success');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      addToast('Your shopping bag is empty.', 'error');
      return;
    }
    if (!user) {
      addToast('Please sign in with Google to place and track your order.', 'info');
      await loginWithGoogle();
      return;
    }

    if (!fullName.trim() || !email.trim() || !line1.trim() || !city.trim() || !postalCode.trim()) {
      addToast('Please complete all required shipping address fields.', 'error');
      return;
    }

    if (paymentMethod === 'stripe_card' && (!cardLast4.trim() || !cardExpiry.trim() || !cardCvc.trim())) {
      addToast('Please complete card details for Stripe Test payment.', 'error');
      return;
    }

    setProcessing(true);
    try {
      // 1. Call server Stripe test payment intent endpoint
      const payRes = await fetch('/api/checkout/payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountCents: Math.round(total * 100),
          currency: 'usd',
          customerEmail: email.trim(),
        }),
      });
      const payData = (await payRes.json()) as {
        mode?: string;
        paymentIntentId?: string;
        error?: string;
      };
      if (!payRes.ok || !payData.paymentIntentId) {
        throw new Error(payData.error || 'Payment authorization failed.');
      }
      setPaymentModeLabel(
        payData.mode === 'stripe_live_test'
          ? 'Stripe Test PaymentIntent Verified'
          : 'Stripe Test Sandbox Authorized',
      );

      // 2. Save order to Firestore
      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const orderNumber = `MSN-${String(Math.floor(100000 + Math.random() * 900000))}`;

      const orderPayload: Omit<Order, 'createdAt' | 'updatedAt'> = {
        id: orderId,
        orderNumber,
        userId: user.uid,
        customerEmail: email.trim(),
        customerName: fullName.trim(),
        shippingAddress: {
          line1: line1.trim(),
          ...(line2.trim() ? { line2: line2.trim() } : {}),
          city: city.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        },
        items: cart.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          colorName: item.selectedColor.name,
          imageUrl: item.imageUrl,
        })),
        subtotal: cartSubtotal,
        shippingCost,
        discountAmount,
        ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
        total,
        paymentMethod,
        paymentStatus: paymentMethod === 'bank_transfer' ? 'pending' : 'paid',
        orderStatus: 'confirmed',
        stripeSessionRef: payData.paymentIntentId,
      };

      const savedOrder = await createCustomerOrder(orderPayload);

      // 3. Optionally save address to customer profile
      if (saveAddress && profile) {
        const existing = profile.savedAddresses || [];
        const alreadyExists = existing.some(
          (a) => a.line1.toLowerCase() === line1.trim().toLowerCase() && a.postalCode === postalCode.trim(),
        );
        if (!alreadyExists && existing.length < 5) {
          await updateUserAddressesAndInfo(user.uid, {
            displayName: fullName.trim(),
            phone: phone.trim(),
            savedAddresses: [
              ...existing,
              {
                id: `addr_${Date.now()}`,
                label: 'Primary Residence',
                recipient: fullName.trim(),
                line1: line1.trim(),
                line2: line2.trim(),
                city: city.trim(),
                postalCode: postalCode.trim(),
                country: country.trim(),
                isDefault: existing.length === 0,
              },
            ],
          });
          await refreshProfile();
        }
      }

      clearCart();
      setConfirmedOrder(savedOrder);
      addToast(`Order ${orderNumber} confirmed.`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Checkout could not be completed.';
      addToast(msg, 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-[#F7F4EF] min-h-screen py-16 px-6"
      >
        <div className="max-w-2xl mx-auto bg-white border border-[#E5DFD5] p-8 sm:p-12 space-y-6">
          <div className="flex items-center gap-3 text-[#9A744B]">
            <CheckCircle2 className="w-7 h-7" />
            <span className="text-xs uppercase tracking-[0.18em]">Order Confirmed</span>
          </div>

          <div>
            <h1 className="font-editorial text-4xl text-[#181715]">
              Thank you, {confirmedOrder.customerName}
            </h1>
            <p className="text-sm text-[#57534E] mt-2">
              Order <strong className="font-mono text-[#181715]">{confirmedOrder.orderNumber}</strong> is now confirmed and queued for white-glove preparation.
            </p>
            {paymentModeLabel && (
              <p className="text-xs font-mono text-[#9A744B] mt-2">
                {paymentModeLabel} · Ref: {confirmedOrder.stripeSessionRef}
              </p>
            )}
          </div>

          <div className="border-t border-b border-[#E5DFD5] py-5 space-y-3">
            {confirmedOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span className="text-[#181715]">
                  {item.name} ({item.colorName}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums text-[#181715]">
                  ${(item.price * item.quantity).toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#57534E]">
              <span>Shipping</span>
              <span className="font-mono">{confirmedOrder.shippingCost === 0 ? 'Complimentary' : `$${confirmedOrder.shippingCost}`}</span>
            </div>
            <div className="flex justify-between text-base font-medium text-[#181715]">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">${confirmedOrder.total.toLocaleString()}</span>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap gap-3">
            <Link
              to="/account"
              className="px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] hover:bg-[#9A744B] transition-colors"
            >
              View Order History
            </Link>
            <Link
              to="/shop"
              className="px-6 py-3 border border-[#181715] text-[#181715] text-xs uppercase tracking-[0.15em] hover:bg-[#EFEAE1] transition-colors"
            >
              Continue Exploring
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF] min-h-screen"
    >
      <div className="border-b border-[#E5DFD5] bg-[#EFEAE1]/60">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">White-Glove Acquisition</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715]">Checkout</h1>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
        {!user && (
          <div className="mb-8 p-5 bg-white border border-[#E5DFD5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#181715]">Sign in required to save and track your order</p>
              <p className="text-xs text-[#57534E] mt-0.5">
                Authenticate with Google to link your delivery address and order history.
              </p>
            </div>
            <button
              type="button"
              onClick={loginWithGoogle}
              className="px-5 py-2.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B] transition-colors whitespace-nowrap"
            >
              Sign In with Google
            </button>
          </div>
        )}

        <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-8">
            {/* Client & Shipping Details */}
            <div className="bg-white border border-[#E5DFD5] p-6 sm:p-8 space-y-5">
              <h2 className="font-editorial text-2xl text-[#181715] border-b border-[#E5DFD5] pb-3">
                01. Client & Delivery Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Phone (Delivery Coordination)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 234 5678"
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Country *</label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Street Address *</label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="240 Mercer Street, Apt 6B"
                  className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Floor / Suite</label>
                  <input
                    type="text"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Postal Code *</label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#57534E] pt-1">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="accent-[#181715]"
                />
                Save this address to my MAISONÉ client profile
              </label>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-[#E5DFD5] p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-3">
                <h2 className="font-editorial text-2xl text-[#181715]">02. Payment Authorization</h2>
                <span className="text-[11px] uppercase tracking-wider text-[#9A744B] flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Stripe Test Mode
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'stripe_card', label: 'Credit Card (Stripe)' },
                    { id: 'apple_pay', label: 'Apple Pay Express' },
                    { id: 'bank_transfer', label: 'Wire Transfer' },
                  ] as { id: PaymentMethod; label: string }[]
                ).map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`p-3 border text-xs uppercase tracking-wider text-center transition-colors ${
                      paymentMethod === method.id
                        ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                        : 'border-[#E5DFD5] text-[#57534E] hover:border-[#181715]'
                    }`}
                  >
                    {method.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'stripe_card' && (
                <div className="space-y-4 pt-2">
                  <div className="p-3 bg-[#EFEAE1] text-xs text-[#57534E] flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#9A744B] shrink-0" />
                    <span>Stripe Test Mode: Card details are authorized via our server PaymentIntent endpoint without real charges.</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Test Card Number</label>
                      <input
                        type="text"
                        value={`•••• •••• •••• ${cardLast4}`}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(-4) || '4242')}
                        className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm font-mono focus:outline-none focus:border-[#9A744B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">Expiry</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm font-mono focus:outline-none focus:border-[#9A744B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">CVC</label>
                      <input
                        type="text"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm font-mono focus:outline-none focus:border-[#9A744B]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'bank_transfer' && (
                <p className="text-xs text-[#57534E] bg-[#EFEAE1] p-4">
                  Wire instructions and pro-forma invoice will be generated upon order confirmation. Production begins upon cleared funds.
                </p>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#E5DFD5] p-6 sm:p-8 space-y-6 self-start">
            <h2 className="font-editorial text-3xl text-[#181715] border-b border-[#E5DFD5] pb-4">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={`${item.productId}_${item.selectedColor.name}`} className="flex justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="text-[#181715] font-medium truncate">{item.name}</p>
                    <p className="text-xs text-[#57534E]">
                      {item.selectedColor.name} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-[#181715] shrink-0">
                    ${(item.price * item.quantity).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-3 border-t border-[#E5DFD5]">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Promo code (e.g. MAISONE10)"
                className="flex-1 px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-xs uppercase tracking-wider focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCouponInline}
                className="px-4 py-2 border border-[#181715] text-xs uppercase tracking-wider hover:bg-[#181715] hover:text-white transition-colors"
              >
                Apply
              </button>
            </div>

            <dl className="space-y-2.5 pt-3 border-t border-[#E5DFD5] text-sm">
              <div className="flex justify-between text-[#57534E]">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums text-[#181715]">${cartSubtotal.toLocaleString()}</dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#9A744B]">
                  <dt>Discount</dt>
                  <dd className="font-mono tabular-nums">−${discountAmount.toLocaleString()}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#57534E]">
                <dt>White-Glove Delivery</dt>
                <dd className="font-mono tabular-nums text-[#181715]">
                  {shippingCost === 0 ? 'Complimentary' : `$${shippingCost}`}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E5DFD5] text-lg font-medium">
                <dt className="text-[#181715]">Total</dt>
                <dd className="font-mono tabular-nums text-[#181715]">${total.toLocaleString()}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={processing || cart.length === 0}
              className="w-full py-4 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] hover:bg-[#9A744B] transition-colors disabled:opacity-50"
            >
              {processing ? 'Authorizing Order...' : `Confirm & Pay $${total.toLocaleString()}`}
            </button>

            <p className="text-xs text-[#57534E] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#9A744B]" />
              25-Year Frame Warranty & 14-Day Home Trial Included
            </p>
          </aside>
        </form>
      </div>
    </motion.div>
  );
};
