import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StudioImage } from './StudioImage.tsx';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  const freeShippingThreshold = 3000;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-[#181715]/45"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#F7F4EF] border-l border-[#E5DFD5] flex flex-col h-full"
            aria-label="Shopping Bag"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#E5DFD5] flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl text-[#181715]">Shopping Bag</h2>
                <p className="text-xs text-[#57534E] tabular-nums">{cartCount} {cartCount === 1 ? 'piece' : 'pieces'} selected</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close Shopping Bag"
                className="p-2 text-[#57534E] hover:text-[#181715] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Complimentary Delivery Notice */}
            <div className="px-6 py-3 bg-[#EFEAE1] border-b border-[#E5DFD5] text-xs text-[#57534E]">
              {remainingForFreeShipping === 0 && cartSubtotal > 0 ? (
                <span className="text-[#181715] font-medium">Complimentary white-glove delivery unlocked.</span>
              ) : (
                <span>
                  Add <strong className="text-[#181715] font-mono tabular-nums">${remainingForFreeShipping.toLocaleString()}</strong> for complimentary white-glove delivery.
                </span>
              )}
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <p className="font-editorial text-2xl text-[#181715] mb-2">Your bag is empty</p>
                  <p className="text-sm text-[#57534E] mb-6 max-w-xs">
                    Explore architectural seating, travertine tables, and alabaster lighting.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setIsCartOpen(false)}
                    className="px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] hover:bg-[#9A744B] transition-colors"
                  >
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}_${item.selectedColor.name}`}
                    className="flex gap-4 pb-5 border-b border-[#E5DFD5]"
                  >
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="w-24 shrink-0 border border-[#E5DFD5]"
                    >
                      <StudioImage
                        src={item.imageUrl}
                        alt={item.name}
                        imagePosition={item.imagePosition}
                        aspectClass="aspect-[4/3]"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={() => setIsCartOpen(false)}
                            className="text-sm font-medium text-[#181715] hover:text-[#9A744B] truncate"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId, item.selectedColor.name)}
                            aria-label="Remove item"
                            className="text-[#8D867C] hover:text-[#181715] transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-[#57534E] mt-0.5">{item.selectedColor.name}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center border border-[#E5DFD5] bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.selectedColor.name, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#57534E] hover:text-[#181715]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-mono tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.selectedColor.name, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#57534E] hover:text-[#181715]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-sm font-mono tabular-nums text-[#181715]">
                          ${(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-[#E5DFD5] bg-white space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.14em] text-[#57534E]">Subtotal</span>
                  <span className="text-lg font-mono tabular-nums font-medium text-[#181715]">
                    ${cartSubtotal.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#57534E]">
                  Taxes and white-glove scheduling finalized at checkout.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={() => setIsCartOpen(false)}
                    className="py-3 text-center border border-[#181715] text-[#181715] text-xs uppercase tracking-[0.14em] hover:bg-[#EFEAE1] transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setIsCartOpen(false)}
                    className="py-3 text-center bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B] transition-colors"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
