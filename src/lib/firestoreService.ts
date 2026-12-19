import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_CATEGORIES, SEED_COUPONS, SEED_PRODUCTS } from '../data/catalog.ts';
import type {
  Category,
  Coupon,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductReview,
  SavedAddress,
  UserProfile,
} from '../types/index.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export const ADMIN_EMAIL = 'mabrat09827@gmail.com';

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return SEED_PRODUCTS;
    }
    return snapshot.docs.map((d) => d.data() as Product);
  } catch (error) {
    console.warn('Falling back to bundled catalog:', error);
    return SEED_PRODUCTS;
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(30));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return SEED_CATEGORIES;
    }
    return snapshot.docs.map((d) => d.data() as Category);
  } catch (error) {
    console.warn('Falling back to bundled categories:', error);
    return SEED_CATEGORIES;
  }
}

export async function seedCatalogToFirestore(): Promise<{ seededProducts: number; seededCategories: number }> {
  try {
    const batch = writeBatch(db);
    for (const category of SEED_CATEGORIES) {
      batch.set(doc(db, 'categories', category.id), {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: category.imageUrl,
        displayOrder: category.displayOrder,
        updatedAt: serverTimestamp(),
      });
    }
    for (const product of SEED_PRODUCTS) {
      batch.set(doc(db, 'products', product.id), {
        id: product.id,
        slug: product.slug,
        name: product.name,
        collection: product.collection,
        category: product.category,
        price: product.price,
        ...(product.compareAtPrice !== undefined ? { compareAtPrice: product.compareAtPrice } : {}),
        description: product.description,
        material: product.material,
        dimensions: product.dimensions,
        primaryColor: product.primaryColor,
        colors: product.colors,
        stock: product.stock,
        featured: product.featured,
        bestSeller: product.bestSeller,
        newArrival: product.newArrival,
        has3dModel: product.has3dModel,
        modelType: product.modelType,
        imageUrl: product.imageUrl,
        ...(product.imagePosition ? { imagePosition: product.imagePosition } : {}),
        ...(product.weightKg !== undefined ? { weightKg: product.weightKg } : {}),
        ...(product.leadTime ? { leadTime: product.leadTime } : {}),
        ...(product.rating !== undefined ? { rating: product.rating } : {}),
        ...(product.reviewCount !== undefined ? { reviewCount: product.reviewCount } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const coupon of SEED_COUPONS) {
      batch.set(doc(db, 'coupons', coupon.code), coupon);
    }
    await batch.commit();
    return { seededProducts: SEED_PRODUCTS.length, seededCategories: SEED_CATEGORIES.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function upsertProduct(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), {
      id: product.id,
      slug: product.slug,
      name: product.name,
      collection: product.collection,
      category: product.category,
      price: Number(product.price),
      ...(product.compareAtPrice ? { compareAtPrice: Number(product.compareAtPrice) } : {}),
      description: product.description,
      material: product.material,
      dimensions: product.dimensions,
      primaryColor: product.primaryColor,
      colors: product.colors.slice(0, 8),
      stock: Math.round(Number(product.stock)),
      featured: Boolean(product.featured),
      bestSeller: Boolean(product.bestSeller),
      newArrival: Boolean(product.newArrival),
      has3dModel: Boolean(product.has3dModel),
      modelType: product.modelType,
      imageUrl: product.imageUrl,
      ...(product.imagePosition ? { imagePosition: product.imagePosition } : {}),
      ...(product.weightKg !== undefined ? { weightKg: Number(product.weightKg) } : {}),
      ...(product.leadTime ? { leadTime: product.leadTime } : {}),
      ...(product.rating !== undefined ? { rating: Number(product.rating) } : {}),
      ...(product.reviewCount !== undefined ? { reviewCount: Math.round(Number(product.reviewCount)) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCategory(category: Category): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await setDoc(doc(db, 'categories', category.id), {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      imageUrl: category.imageUrl,
      displayOrder: Math.round(Number(category.displayOrder)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid,
      email: email || `${uid}@maisone.client`,
      displayName: displayName || 'MAISONÉ Collector',
      role: 'customer',
      savedAddresses: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserAddressesAndInfo(
  uid: string,
  payload: { displayName: string; phone?: string; savedAddresses: SavedAddress[] },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: payload.displayName.slice(0, 100),
      ...(payload.phone !== undefined ? { phone: payload.phone.slice(0, 40) } : {}),
      savedAddresses: payload.savedAddresses.slice(0, 5),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserWishlistIds(uid: string): Promise<string[]> {
  const path = `wishlists/${uid}/items`;
  try {
    const q = query(collection(db, 'wishlists', uid, 'items'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addToUserWishlist(uid: string, productId: string): Promise<void> {
  const path = `wishlists/${uid}/items/${productId}`;
  try {
    await setDoc(doc(db, 'wishlists', uid, 'items', productId), {
      userId: uid,
      productId,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFromUserWishlist(uid: string, productId: string): Promise<void> {
  const path = `wishlists/${uid}/items/${productId}`;
  try {
    await deleteDoc(doc(db, 'wishlists', uid, 'items', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCustomerOrder(order: Omit<Order, 'createdAt' | 'updatedAt'>): Promise<Order> {
  const path = `orders/${order.id}`;
  try {
    const payload = {
      ...order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'orders', order.id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusAdmin(
  orderId: string,
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function validateCouponCode(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!normalized || normalized.length < 3) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (snap.exists()) {
      const coupon = snap.data() as Coupon;
      return coupon.active ? coupon : null;
    }
  } catch {
    // Fallback to bundled active coupons if coupons collection is not yet seeded
  }
  const fallback = SEED_COUPONS.find((c) => c.code === normalized && c.active);
  return fallback ?? null;
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('productId', '==', productId), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProductReview);
  } catch (error) {
    console.warn('Could not load product reviews:', error);
    return [];
  }
}

export async function submitProductReview(
  review: Omit<ProductReview, 'createdAt'>,
): Promise<void> {
  const path = `reviews/${review.id}`;
  try {
    await setDoc(doc(db, 'reviews', review.id), {
      ...review,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const safeId = normalized.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `subscribers/${safeId}`;
  try {
    await setDoc(doc(db, 'subscribers', safeId), {
      email: normalized,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
