import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Database,
  Edit3,
  FolderTree,
  Package,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { STUDIO_IMAGES } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import {
  fetchAllOrdersForAdmin,
  fetchAllUsersForAdmin,
  removeCategory,
  removeProduct,
  seedCatalogToFirestore,
  updateOrderStatusAdmin,
  upsertCategory,
  upsertProduct,
} from '../lib/firestoreService.ts';
import type {
  Category,
  ModelType,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  UserProfile,
} from '../types/index.ts';

type AdminTab = 'analytics' | 'products' | 'categories' | 'orders' | 'customers';

const MODEL_TYPES: ModelType[] = [
  'sofa',
  'lounge_chair',
  'dining_table',
  'coffee_table',
  'floor_lamp',
  'table_lamp',
  'platform_bed',
  'nightstand',
  'vessel',
];

const EMPTY_PRODUCT: Product = {
  id: '',
  slug: '',
  name: '',
  collection: 'Atelier Edition',
  category: 'Sofas & Sectionals',
  price: 1800,
  description: 'Crafted from solid natural materials with architectural proportion.',
  material: 'Solid European Oak, Belgian Bouclé',
  dimensions: '180 W × 85 D × 75 H cm',
  primaryColor: 'Warm Ivory',
  colors: [{ name: 'Warm Ivory', hex: '#EDE8DF' }],
  stock: 10,
  featured: false,
  bestSeller: false,
  newArrival: true,
  has3dModel: true,
  modelType: 'sofa',
  imageUrl: STUDIO_IMAGES.boucleSofa,
  weightKg: 35,
  leadTime: '2–3 weeks white-glove delivery',
};

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    loginWithGoogle,
    products,
    categories,
    refreshCatalog,
    addToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Product Form Modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState<string>(STUDIO_IMAGES.boucleSofa);

  const loadAdminRecords = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [ords, usrs] = await Promise.all([
        fetchAllOrdersForAdmin(),
        fetchAllUsersForAdmin(),
      ]);
      setOrders(ords);
      setCustomers(usrs);
    } catch (err) {
      console.error('Admin fetch warning:', err);
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdminRecords();
  }, [loadAdminRecords]);

  const analytics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const totalUnits = orders.reduce(
      (sum, o) => sum + o.items.reduce((acc, item) => acc + item.quantity, 0),
      0,
    );
    const lowStock = products.filter((p) => p.stock <= 5).length;

    const categoryCounts = categories.map((c) => ({
      name: c.name,
      count: products.filter((p) => p.category === c.name).length,
      avgPrice: Math.round(
        products
          .filter((p) => p.category === c.name)
          .reduce((s, p, _, arr) => s + p.price / (arr.length || 1), 0),
      ),
    }));

    return { totalRevenue, totalUnits, lowStock, categoryCounts };
  }, [orders, products, categories]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.name} ${p.category} ${p.material}`.toLowerCase().includes(q),
    );
  }, [products, productSearch]);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const res = await seedCatalogToFirestore();
      await refreshCatalog();
      addToast(`Synced ${res.seededProducts} products & ${res.seededCategories} categories to Firestore.`, 'success');
    } catch {
      addToast('Could not sync catalog to Firestore.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const cleanName = editingProduct.name.trim();
    if (cleanName.length < 2) {
      addToast('Product name must be at least 2 characters.', 'error');
      return;
    }
    setSavingProduct(true);
    try {
      const slug =
        editingProduct.slug.trim() ||
        cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const id =
        editingProduct.id.trim() ||
        `prod_${slug.replace(/-/g, '_').slice(0, 40)}_${Date.now().toString().slice(-4)}`;

      await upsertProduct({
        ...editingProduct,
        id,
        slug,
        name: cleanName,
      });
      await refreshCatalog();
      setEditingProduct(null);
      addToast(`Saved "${cleanName}" to Firestore.`, 'success');
    } catch {
      addToast('Failed to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    try {
      await removeProduct(prod.id);
      await refreshCatalog();
      addToast(`Removed "${prod.name}".`, 'info');
    } catch {
      addToast('Could not remove product.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = `cat_${slug.replace(/-/g, '_')}`;
    const newCat: Category = {
      id,
      name: catName.trim(),
      slug,
      description: catDesc.trim() || 'Curated architectural furniture.',
      imageUrl: catImage,
      displayOrder: categories.length + 1,
    };
    try {
      await upsertCategory(newCat);
      await refreshCatalog();
      setCatName('');
      setCatDesc('');
      addToast(`Category "${newCat.name}" saved.`, 'success');
    } catch {
      addToast('Failed to save category.', 'error');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await removeCategory(cat.id);
      await refreshCatalog();
      addToast(`Removed category "${cat.name}".`, 'info');
    } catch {
      addToast('Could not remove category.', 'error');
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    orderStatus: OrderStatus,
    paymentStatus: PaymentStatus,
  ) => {
    try {
      await updateOrderStatusAdmin(orderId, orderStatus, paymentStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus, paymentStatus } : o)),
      );
      addToast('Order fulfillment status updated.', 'success');
    } catch {
      addToast('Unable to update order status.', 'error');
    }
  };

  if (!authReady) {
    return <div className="p-16 text-center text-sm text-[#57534E]">Verifying administrator credentials...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-[#F7F4EF] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#E5DFD5] p-8 text-center space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B]">Protected Route</p>
          <h1 className="font-editorial text-3xl text-[#181715]">MAISONÉ Admin Atelier</h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Sign in with your authorized administrator Google account to manage inventory, categories, client orders, and analytics.
          </p>
          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] hover:bg-[#9A744B] transition-colors"
          >
            Sign In as Administrator
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] bg-[#F7F4EF] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-[#E5DFD5] p-8 text-center space-y-5">
          <ShieldAlert className="w-8 h-8 text-[#9A744B] mx-auto" />
          <h1 className="font-editorial text-3xl text-[#181715]">Administrator Access Restricted</h1>
          <p className="text-sm text-[#57534E]">
            Signed in as <strong className="text-[#181715]">{user.email}</strong>. This route requires administrator privileges.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em]"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF] min-h-screen"
    >
      {/* Admin Header */}
      <div className="border-b border-[#E5DFD5] bg-[#181715] text-[#F7F4EF]">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Operations Console</p>
            <h1 className="font-editorial text-4xl text-[#F7F4EF]">MAISONÉ Management Suite</h1>
          </div>

          <button
            type="button"
            onClick={handleSeedCatalog}
            disabled={seeding}
            className="px-5 py-2.5 border border-[#9A744B] text-[#E5D3BC] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B] hover:text-white transition-colors inline-flex items-center gap-2 self-start md:self-auto"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? 'Syncing Catalogue...' : 'Sync Seed Catalogue to Firestore'}
          </button>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E5DFD5] pb-5 mb-8">
          {(
            [
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'products', label: `Products (${products.length})`, icon: ShoppingBag },
              { id: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
              { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
              { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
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

        {/* Analytics Tab */}
        {tab === 'analytics' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-[#E5DFD5] p-6">
                <p className="text-xs uppercase tracking-wider text-[#57534E]">Gross Order Volume</p>
                <p className="text-3xl font-mono tabular-nums text-[#181715] mt-2">
                  ${analytics.totalRevenue.toLocaleString()}
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD5] p-6">
                <p className="text-xs uppercase tracking-wider text-[#57534E]">Orders Placed</p>
                <p className="text-3xl font-mono tabular-nums text-[#181715] mt-2">{orders.length}</p>
              </div>
              <div className="bg-white border border-[#E5DFD5] p-6">
                <p className="text-xs uppercase tracking-wider text-[#57534E]">Catalogue Pieces</p>
                <p className="text-3xl font-mono tabular-nums text-[#181715] mt-2">{products.length}</p>
              </div>
              <div className="bg-white border border-[#E5DFD5] p-6">
                <p className="text-xs uppercase tracking-wider text-[#57534E]">Low Stock Alerts (≤ 5)</p>
                <p className="text-3xl font-mono tabular-nums text-[#9A744B] mt-2">{analytics.lowStock}</p>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD5] p-6 sm:p-8 space-y-5">
              <h2 className="font-editorial text-2xl text-[#181715]">Inventory & Price Distribution by Category</h2>
              <div className="space-y-4">
                {analytics.categoryCounts.map((c) => {
                  const pct = products.length ? Math.round((c.count / products.length) * 100) : 0;
                  return (
                    <div key={c.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#181715]">{c.name}</span>
                        <span className="font-mono tabular-nums text-[#57534E]">
                          {c.count} pieces · Avg ${c.avgPrice.toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#EFEAE1]">
                        <div className="h-full bg-[#9A744B]" style={{ width: `${Math.max(8, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Products Tab */}
        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name, category, or material..."
                className="sm:w-80 px-4 py-2.5 bg-white border border-[#E5DFD5] text-xs focus:outline-none focus:border-[#9A744B]"
              />
              <button
                type="button"
                onClick={() => setEditingProduct({ ...EMPTY_PRODUCT })}
                className="px-5 py-2.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#9A744B] transition-colors self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>

            <div className="bg-white border border-[#E5DFD5] overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[#E5DFD5] text-xs uppercase tracking-wider text-[#57534E] bg-[#EFEAE1]/50">
                  <tr>
                    <th className="p-4">Piece</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Flags</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD5]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F7F4EF]/50">
                      <td className="p-4 font-medium text-[#181715]">{p.name}</td>
                      <td className="p-4 text-xs text-[#57534E]">{p.category}</td>
                      <td className="p-4 font-mono tabular-nums">${p.price.toLocaleString()}</td>
                      <td className="p-4 font-mono tabular-nums">{p.stock}</td>
                      <td className="p-4 text-xs text-[#9A744B]">
                        {[p.featured && 'Featured', p.bestSeller && 'Best Seller', p.newArrival && 'New']
                          .filter(Boolean)
                          .join(' · ') || 'Standard'}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-1.5 text-[#57534E] hover:text-[#181715]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 text-[#8D867C] hover:text-[#7A2E25]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories Tab */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-3">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-white border border-[#E5DFD5] p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-editorial text-2xl text-[#181715]">{cat.name}</p>
                    <p className="text-xs text-[#57534E] mt-0.5">{cat.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="p-2 text-[#8D867C] hover:text-[#7A2E25]"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCategory} className="lg:col-span-5 bg-white border border-[#E5DFD5] p-6 space-y-4 self-start">
              <h2 className="font-editorial text-2xl text-[#181715]">Create Category</h2>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category Name"
                className="w-full px-3 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
              />
              <textarea
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Editorial description"
                className="w-full px-3 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm"
              />
              <select
                value={catImage}
                onChange={(e) => setCatImage(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-xs"
              >
                <option value={STUDIO_IMAGES.boucleSofa}>Studio Photo: Bouclé Sofa</option>
                <option value={STUDIO_IMAGES.walnutChair}>Studio Photo: Walnut Chair</option>
                <option value={STUDIO_IMAGES.travertineTable}>Studio Photo: Travertine Table</option>
                <option value={STUDIO_IMAGES.alabasterLamp}>Studio Photo: Alabaster Lamp</option>
                <option value={STUDIO_IMAGES.craftsmanshipBed}>Studio Photo: Smoked Oak Bed</option>
                <option value={STUDIO_IMAGES.heroLiving}>Studio Photo: Living Sanctuary</option>
              </select>
              <button
                type="submit"
                className="w-full py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B]"
              >
                Save Category
              </button>
            </form>
          </div>
        )}

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {loadingAdminData ? (
              <div className="p-8 bg-white border border-[#E5DFD5] text-sm text-[#57534E]">Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="p-10 bg-white border border-[#E5DFD5] text-center text-sm text-[#57534E]">
                No customer orders recorded in Firestore yet.
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="bg-white border border-[#E5DFD5] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-medium text-[#181715]">{order.orderNumber}</span>
                      <span className="text-xs text-[#57534E]">{order.customerName} ({order.customerEmail})</span>
                    </div>
                    <p className="text-xs text-[#57534E]">
                      {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                    </p>
                    <p className="font-mono tabular-nums text-sm text-[#181715]">
                      Total: ${order.total.toLocaleString()} · Payment: {order.paymentStatus}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        handleOrderStatusChange(
                          order.id,
                          e.target.value as OrderStatus,
                          order.paymentStatus,
                        )
                      }
                      className="px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-xs uppercase tracking-wider"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="crafting">Crafting</option>
                      <option value="in_transit">In Transit</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>

                    <select
                      value={order.paymentStatus}
                      onChange={(e) =>
                        handleOrderStatusChange(
                          order.id,
                          order.orderStatus,
                          e.target.value as PaymentStatus,
                        )
                      }
                      className="px-3 py-2 border border-[#E5DFD5] bg-[#F7F4EF] text-xs uppercase tracking-wider"
                    >
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Customers Tab */}
        {tab === 'customers' && (
          <div className="bg-white border border-[#E5DFD5] overflow-x-auto">
            {customers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#57534E]">No registered customer profiles yet.</div>
            ) : (
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#E5DFD5] text-xs uppercase tracking-wider text-[#57534E] bg-[#EFEAE1]/50">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Saved Addresses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD5]">
                  {customers.map((c) => (
                    <tr key={c.uid}>
                      <td className="p-4 font-medium text-[#181715]">{c.displayName}</td>
                      <td className="p-4 text-[#57534E]">{c.email}</td>
                      <td className="p-4 text-xs uppercase tracking-wider text-[#9A744B]">{c.role}</td>
                      <td className="p-4 font-mono tabular-nums">{c.savedAddresses?.length || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#181715]/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl bg-[#F7F4EF] border border-[#E5DFD5] p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-3">
              <h2 className="font-editorial text-3xl text-[#181715]">
                {editingProduct.id ? 'Edit Piece' : 'Add New Piece'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 text-[#57534E] hover:text-[#181715]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Category *</label>
                <select
                  value={editingProduct.category}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Price (USD) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Stock *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingProduct.stock}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">3D Geometry</label>
                <select
                  value={editingProduct.modelType}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, modelType: e.target.value as ModelType })
                  }
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm"
                >
                  {MODEL_TYPES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Materials *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.material}
                  onChange={(e) => setEditingProduct({ ...editingProduct, material: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Dimensions *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.dimensions}
                  onChange={(e) => setEditingProduct({ ...editingProduct, dimensions: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Studio Photograph</label>
              <select
                value={editingProduct.imageUrl}
                onChange={(e) => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm"
              >
                <option value={STUDIO_IMAGES.boucleSofa}>Curved Bouclé Sofa</option>
                <option value={STUDIO_IMAGES.walnutChair}>Walnut & Leather Lounge Chair</option>
                <option value={STUDIO_IMAGES.travertineTable}>Fluted Travertine Table</option>
                <option value={STUDIO_IMAGES.alabasterLamp}>Alabaster & Bronze Lamp</option>
                <option value={STUDIO_IMAGES.craftsmanshipBed}>Smoked Oak Platform Bed</option>
                <option value={STUDIO_IMAGES.heroLiving}>Living Room Sanctuary</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={editingProduct.description}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                className="w-full px-3 py-2 border border-[#E5DFD5] bg-white text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProduct.featured}
                  onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })}
                />
                Featured
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProduct.bestSeller}
                  onChange={(e) => setEditingProduct({ ...editingProduct, bestSeller: e.target.checked })}
                />
                Best Seller
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProduct.newArrival}
                  onChange={(e) => setEditingProduct({ ...editingProduct, newArrival: e.target.checked })}
                />
                New Arrival
              </label>
            </div>

            <div className="pt-4 border-t border-[#E5DFD5] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 border border-[#E5DFD5] text-xs uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-2.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-wider hover:bg-[#9A744B]"
              >
                {savingProduct ? 'Saving...' : 'Save Piece'}
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
};
