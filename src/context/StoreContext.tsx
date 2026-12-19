import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../data/catalog.ts';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase.ts';
import {
  addToUserWishlist,
  ADMIN_EMAIL,
  ensureUserProfile,
  fetchCategories,
  fetchProducts,
  fetchUserWishlistIds,
  removeFromUserWishlist,
} from '../lib/firestoreService.ts';
import type {
  CartItem,
  Category,
  Product,
  ProductColorOption,
  ToastMessage,
  UserProfile,
} from '../types/index.ts';

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;

  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, color?: ProductColorOption, quantity?: number) => void;
  updateCartQuantity: (productId: string, colorName: string, quantity: number) => void;
  removeFromCart: (productId: string, colorName: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;

  wishlistIds: string[];
  toggleWishlist: (product: Product) => Promise<void>;
  isWishlisted: (productId: string) => boolean;

  compareIds: string[];
  toggleCompare: (product: Product) => void;
  clearCompare: () => void;

  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  toasts: ToastMessage[];
  addToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'maisone_cart_v1';
const WISHLIST_STORAGE_KEY = 'maisone_wishlist_v1';
const COMPARE_STORAGE_KEY = 'maisone_compare_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COMPARE_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [prods, cats] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(prods);
      setCategories(cats);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const loadUserContext = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      return;
    }
    try {
      const userProfile = await ensureUserProfile(
        firebaseUser.uid,
        firebaseUser.email || '',
        firebaseUser.displayName || 'MAISONÉ Client',
      );
      setProfile(userProfile);

      const remoteWishlist = await fetchUserWishlistIds(firebaseUser.uid);
      setWishlistIds((prev) => {
        const merged = Array.from(new Set([...remoteWishlist, ...prev]));
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      });
    } catch (error) {
      console.error('Failed loading user context:', error);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      await loadUserContext(firebaseUser);
    });
    return unsub;
  }, [loadUserContext]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds]);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    return (
      (user.email === ADMIN_EMAIL && user.emailVerified) ||
      profile?.role === 'admin'
    );
  }, [user, profile]);

  const loginWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithGoogle();
      addToast(`Welcome back, ${result.user.displayName || 'Collector'}`, 'success');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      addToast(msg, 'error');
    }
  }, [addToast]);

  const logout = useCallback(async () => {
    await signOutUser();
    setProfile(null);
    addToast('Signed out of your MAISONÉ account.', 'info');
  }, [addToast]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadUserContext(user);
    }
  }, [user, loadUserContext]);

  const addToCart = useCallback(
    (product: Product, color?: ProductColorOption, quantity = 1) => {
      const chosenColor = color || product.colors[0] || { name: product.primaryColor, hex: '#DDD3C2' };
      const safeQty = Math.max(1, Math.min(20, quantity));
      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (item) => item.productId === product.id && item.selectedColor.name === chosenColor.name,
        );
        if (existingIdx >= 0) {
          const next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: Math.min(20, next[existingIdx].quantity + safeQty),
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            imagePosition: product.imagePosition,
            selectedColor: chosenColor,
            quantity: safeQty,
            dimensions: product.dimensions,
          },
        ];
      });
      addToast(`Added ${product.name} (${chosenColor.name}) to bag.`, 'success');
      setIsCartOpen(true);
    },
    [addToast],
  );

  const updateCartQuantity = useCallback((productId: string, colorName: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) =>
        prev.filter((item) => !(item.productId === productId && item.selectedColor.name === colorName)),
      );
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.selectedColor.name === colorName
          ? { ...item, quantity: Math.min(20, quantity) }
          : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback(
    (productId: string, colorName: string) => {
      setCart((prev) =>
        prev.filter((item) => !(item.productId === productId && item.selectedColor.name === colorName)),
      );
      addToast('Removed piece from shopping bag.', 'info');
    },
    [addToast],
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const toggleWishlist = useCallback(
    async (product: Product) => {
      const exists = wishlistIds.includes(product.id);
      if (exists) {
        setWishlistIds((prev) => prev.filter((id) => id !== product.id));
        addToast(`Removed ${product.name} from wishlist.`, 'info');
        if (user) {
          try {
            await removeFromUserWishlist(user.uid, product.id);
          } catch (err) {
            console.error(err);
          }
        }
      } else {
        setWishlistIds((prev) => [...prev, product.id]);
        addToast(`Saved ${product.name} to wishlist.`, 'success');
        if (user) {
          try {
            await addToUserWishlist(user.uid, product.id);
          } catch (err) {
            console.error(err);
          }
        }
      }
    },
    [wishlistIds, user, addToast],
  );

  const toggleCompare = useCallback(
    (product: Product) => {
      setCompareIds((prev) => {
        if (prev.includes(product.id)) {
          addToast(`Removed ${product.name} from comparison.`, 'info');
          return prev.filter((id) => id !== product.id);
        }
        if (prev.length >= 3) {
          addToast('Compare up to 3 pieces simultaneously. Remove one to add another.', 'info');
          return prev;
        }
        addToast(`Added ${product.name} to comparison.`, 'success');
        return [...prev, product.id];
      });
    },
    [addToast],
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, []);

  const value: StoreContextValue = {
    products,
    categories,
    loadingCatalog,
    refreshCatalog,
    user,
    authReady,
    profile,
    isAdmin,
    loginWithGoogle,
    logout,
    refreshProfile,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    wishlistIds,
    toggleWishlist,
    isWishlisted,
    compareIds,
    toggleCompare,
    clearCompare,
    quickViewProduct,
    setQuickViewProduct,
    searchOpen,
    setSearchOpen,
    toasts,
    addToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
