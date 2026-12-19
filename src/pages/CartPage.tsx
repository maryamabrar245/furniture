import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { validateCouponCode } from '../lib/firestoreService.ts';
import type { Coupon } from '../types/index.ts';
import { StudioImage } from '../components/StudioImage.tsx';

export const CartPage: React.FC = () => {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, addToast } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const shippingCost = cartSubtotal === 0 ? 0 : cartSubtotal >= 3000 ? 0 : 195;
  const discountAmount = appliedCoupon
    ? Math.round((cartSubtotal * appliedCoupon.discountPercent) / 100)
    : 0;
  const grandTotal = Math.max(0, cartSubtotal - discountAmount + shippingCost);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const coupon = await validateCouponCode(couponInput);
      if (!coupon) {
        addToast('Promo code is invalid or expired. Try MAISONE10 or WELCOME5.', 'error');
        return;
      }
      if (cartSubtotal < coupon.minOrderAmount) {
        addToast(`Code ${coupon.code} requires a minimum subtotal of $${coupon.minOrderAmount.toLocaleString()}.`, 'info');
        return;
      }
      setAppliedCoupon(coupon);
      addToast(`Applied ${coupon.code}: ${coupon.discountPercent}% privilege.`, 'success');
    } finally {
      setCheckingCoupon(false);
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
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Acquisition</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715]">Shopping Bag</h1>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
        {cart.length === 0 ? (
          <div className="bg-white border border-[#E5DFD5] p-12 text-center space-y-4">
            <h2 className="font-editorial text-3xl text-[#181715]">Your shopping bag is currently empty</h2>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Explore our sculptural sofas, honed stone tables, and Spanish alabaster lighting.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] hover:bg-[#9A744B] transition-colors"
            >
              Explore Catalogue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Cart Table */}
            <div className="lg:col-span-8 space-y-5">
              {cart.map((item) => (
                <div
                  key={`${item.productId}_${item.selectedColor.name}`}
                  className="bg-white border border-[#E5DFD5] p-5 flex flex-col sm:flex-row gap-6 items-start sm:items-center"
                >
                  <Link to={`/product/${item.slug}`} className="w-full sm:w-36 shrink-0 border border-[#E5DFD5]">
                    <StudioImage
                      src={item.imageUrl}
                      alt={item.name}
                      imagePosition={item.imagePosition}
                      aspectClass="aspect-[4/3]"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-editorial text-2xl text-[#181715] hover:text-[#9A744B]"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#57534E]">
                      Finish: <span className="text-[#181715]">{item.selectedColor.name}</span> ·{' '}
                      <span className="font-mono">{item.dimensions}</span>
                    </p>
                    <p className="text-xs font-mono tabular-nums text-[#57534E]">
                      Unit price: ${item.price.toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-6">
                    <div className="flex items-center border border-[#E5DFD5] bg-[#F7F4EF]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.selectedColor.name, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 flex items-center justify-center text-[#57534E] hover:text-[#181715]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-mono tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.selectedColor.name, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-9 h-9 flex items-center justify-center text-[#57534E] hover:text-[#181715]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-mono tabular-nums text-base font-medium text-[#181715] w-24 text-right">
                      ${(item.price * item.quantity).toLocaleString()}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.selectedColor.name)}
                      aria-label="Remove item"
                      className="text-[#8D867C] hover:text-[#181715] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-white border border-[#E5DFD5] p-7 space-y-6 self-start">
              <h2 className="font-editorial text-3xl text-[#181715] pb-4 border-b border-[#E5DFD5]">
                Order Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label className="block text-xs uppercase tracking-[0.13em] text-[#57534E]">
                  Client Privilege Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#8D867C] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="MAISONE10"
                      className="w-full pl-9 pr-3 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-xs uppercase tracking-wider focus:outline-none focus:border-[#9A744B]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={checkingCoupon}
                    className="px-4 py-2.5 border border-[#181715] text-xs uppercase tracking-wider hover:bg-[#181715] hover:text-[#F7F4EF] transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-[#9A744B]">
                    {appliedCoupon.code} applied ({appliedCoupon.discountPercent}% off)
                  </p>
                )}
              </form>

              <dl className="space-y-3 pt-4 border-t border-[#E5DFD5] text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#57534E]">Subtotal</dt>
                  <dd className="font-mono tabular-nums text-[#181715]">${cartSubtotal.toLocaleString()}</dd>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#9A744B]">
                    <dt>Privilege ({appliedCoupon?.code})</dt>
                    <dd className="font-mono tabular-nums">−${discountAmount.toLocaleString()}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#57534E]">White-Glove Delivery</dt>
                  <dd className="font-mono tabular-nums text-[#181715]">
                    {shippingCost === 0 ? 'Complimentary' : `$${shippingCost}`}
                  </dd>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#E5DFD5] text-base font-medium">
                  <dt className="text-[#181715]">Estimated Total</dt>
                  <dd className="font-mono tabular-nums text-[#181715]">${grandTotal.toLocaleString()}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() =>
                  navigate('/checkout', {
                    state: { couponCode: appliedCoupon?.code || '', discountAmount },
                  })
                }
                className="w-full py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] hover:bg-[#9A744B] transition-colors flex items-center justify-center gap-2"
              >
                Proceed to Checkout <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </aside>
          </div>
        )}
      </div>
    </motion.div>
  );
};
