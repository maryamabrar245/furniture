import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Box, Heart, Image as ImageIcon, Minus, Plus, Ruler, Scale, ShoppingBag, Star, ZoomIn } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { fetchProductReviews, submitProductReview } from '../lib/firestoreService.ts';
import type { ProductReview } from '../types/index.ts';
import { Product3DViewer } from '../components/Product3DViewer.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const {
    products,
    addToCart,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    compareIds,
    user,
    loginWithGoogle,
    addToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug],
  );

  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [viewMode, setViewMode] = useState<'photo' | '3d' | 'blueprint'>('photo');
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedColorIndex(0);
    setQuantity(1);
    setViewMode('photo');
    setZoomed(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    fetchProductReviews(product.id).then(setReviews);
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-editorial text-4xl text-[#181715]">Piece Not Found</h1>
        <p className="text-sm text-[#57534E]">This piece may have been archived from our seasonal edition.</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em]"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const activeColor = product.colors[selectedColorIndex] || product.colors[0];
  const wishlisted = isWishlisted(product.id);
  const compared = compareIds.includes(product.id);
  const relatedProducts = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 3);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    if (reviewTitle.trim().length < 2 || reviewComment.trim().length < 5) {
      addToast('Please provide a review headline and brief commentary.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newReview: Omit<ProductReview, 'createdAt'> = {
        id,
        productId: product.id,
        userId: user.uid,
        authorName: user.displayName || 'MAISONÉ Client',
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      };
      await submitProductReview(newReview);
      setReviews((prev) => [{ ...newReview, createdAt: new Date().toISOString() }, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      addToast('Thank you — your review has been published.', 'success');
    } catch {
      addToast('Unable to submit review right now.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF]"
    >
      {/* Breadcrumb */}
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 pt-6 pb-4 text-xs uppercase tracking-[0.12em] text-[#57534E] flex items-center gap-2">
        <Link to="/" className="hover:text-[#181715]">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#181715]">Shop</Link>
        <span>/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-[#181715]">
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-[#181715] truncate">{product.name}</span>
      </div>

      {/* Main Contiguous PDP Layout */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left: Sticky Visual Studio */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 self-start space-y-4">
          {viewMode === 'photo' && (
            <div
              onClick={() => setZoomed((z) => !z)}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setZoomed(false)}
              className={`relative aspect-[4/3] border border-[#E5DFD5] bg-[#EFEAE1] overflow-hidden ${
                zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            >
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                style={{
                  objectPosition: product.imagePosition || 'center center',
                  transformOrigin: zoomOrigin,
                }}
                className={`w-full h-full object-cover transition-transform duration-300 ${
                  zoomed ? 'scale-[1.85]' : 'scale-100'
                }`}
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomed((z) => !z);
                }}
                className="absolute bottom-4 right-4 bg-[#F7F4EF]/95 border border-[#E5DFD5] px-3 py-1.5 text-[11px] uppercase tracking-wider text-[#181715] flex items-center gap-1.5"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                {zoomed ? 'Reset Zoom' : 'Click to Zoom'}
              </button>
            </div>
          )}

          {viewMode === '3d' && (
            <Product3DViewer
              modelType={product.modelType}
              productName={product.name}
              colors={product.colors}
              selectedColor={activeColor}
              onSelectColor={(c) => {
                const idx = product.colors.findIndex((item) => item.name === c.name);
                if (idx >= 0) setSelectedColorIndex(idx);
              }}
            />
          )}

          {viewMode === 'blueprint' && (
            <div className="aspect-[4/3] border border-[#E5DFD5] bg-white p-8 flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A744B]">Architectural Elevation</p>
                  <h3 className="font-editorial text-2xl text-[#181715]">{product.name}</h3>
                </div>
                <span className="font-mono text-xs text-[#57534E]">{product.dimensions}</span>
              </div>

              <div className="flex-1 flex items-center justify-center py-6">
                <svg viewBox="0 0 420 210" className="w-full max-w-md text-[#181715]" fill="none">
                  <line x1="20" y1="175" x2="400" y2="175" stroke="#D5CEC3" strokeWidth="1" strokeDasharray="4 4" />
                  <rect x="65" y="55" width="290" height="110" stroke="currentColor" strokeWidth="1.2" />
                  <rect x="85" y="75" width="250" height="70" stroke="#9A744B" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1="65" y1="190" x2="355" y2="190" stroke="#9A744B" strokeWidth="1" />
                  <text x="210" y="204" textAnchor="middle" fill="#57534E" fontSize="10" fontFamily="monospace">
                    {product.dimensions}
                  </text>
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-[#E5DFD5] pt-4 text-xs text-[#57534E]">
                <div>
                  <span className="block uppercase tracking-wider text-[10px] text-[#8D867C]">Material</span>
                  <span className="text-[#181715] font-medium">{product.material}</span>
                </div>
                <div>
                  <span className="block uppercase tracking-wider text-[10px] text-[#8D867C]">Net Weight</span>
                  <span className="text-[#181715] font-mono tabular-nums">{product.weightKg || 28} kg</span>
                </div>
                <div>
                  <span className="block uppercase tracking-wider text-[10px] text-[#8D867C]">Dispatch</span>
                  <span className="text-[#181715]">{product.leadTime || 'White-glove delivery'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Media Switcher Tabs */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`py-3 px-4 border text-xs uppercase tracking-[0.13em] flex items-center justify-center gap-2 transition-colors ${
                viewMode === 'photo'
                  ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                  : 'bg-white border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Editorial Photo
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              disabled={!product.has3dModel}
              className={`py-3 px-4 border text-xs uppercase tracking-[0.13em] flex items-center justify-center gap-2 transition-colors disabled:opacity-40 ${
                viewMode === '3d'
                  ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                  : 'bg-white border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Interactive
            </button>
            <button
              type="button"
              onClick={() => setViewMode('blueprint')}
              className={`py-3 px-4 border text-xs uppercase tracking-[0.13em] flex items-center justify-center gap-2 transition-colors ${
                viewMode === 'blueprint'
                  ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                  : 'bg-white border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              Specifications
            </button>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3 pb-6 border-b border-[#E5DFD5]">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B]">
              {product.collection} · {product.category}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715] leading-[1.08]">
              {product.name}
            </h1>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-baseline gap-3 font-mono tabular-nums">
                <span className="text-2xl font-medium text-[#181715]">
                  ${product.price.toLocaleString()}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-sm text-[#8D867C] line-through">
                    ${product.compareAtPrice.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                <Star className="w-3.5 h-3.5 fill-[#9A744B] text-[#9A744B]" />
                <span className="font-mono tabular-nums text-[#181715]">{product.rating || 4.9}</span>
                <span>({(product.reviewCount || 18) + reviews.length} reviews)</span>
              </div>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            {product.description}
          </p>

          {/* Finish / Color Swatches */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.13em]">
              <span className="text-[#57534E]">Selected Finish</span>
              <span className="text-[#181715] font-medium">
                {activeColor?.name}
                {activeColor?.finishNote ? ` — ${activeColor.finishNote}` : ''}
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              {product.colors.map((color, idx) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColorIndex(idx)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 border text-xs transition-colors ${
                    idx === selectedColorIndex
                      ? 'border-[#181715] bg-white text-[#181715]'
                      : 'border-[#E5DFD5] bg-transparent text-[#57534E] hover:border-[#9A744B]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-[#D5CEC3]"
                    style={{ backgroundColor: color.hex }}
                  />
                  <span>{color.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Add to Bag */}
          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#E5DFD5] bg-white h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease Quantity"
                  className="w-11 h-full flex items-center justify-center text-[#57534E] hover:text-[#181715]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-mono tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase Quantity"
                  className="w-11 h-full flex items-center justify-center text-[#57534E] hover:text-[#181715]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => addToCart(product, activeColor, quantity)}
                className="flex-1 h-12 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-[#9A744B] transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Shopping Bag
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`h-11 border text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors ${
                  wishlisted
                    ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                    : 'bg-white border-[#E5DFD5] text-[#181715] hover:border-[#181715]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                {wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product)}
                className={`h-11 border text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors ${
                  compared
                    ? 'bg-[#9A744B] text-white border-[#9A744B]'
                    : 'bg-white border-[#E5DFD5] text-[#181715] hover:border-[#181715]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                {compared ? 'In Comparison' : 'Compare Piece'}
              </button>
            </div>
          </div>

          {/* Architectural Details Table */}
          <dl className="pt-6 border-t border-[#E5DFD5] divide-y divide-[#E5DFD5] text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#57534E]">Materials</dt>
              <dd className="text-right text-[#181715]">{product.material}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#57534E]">Dimensions</dt>
              <dd className="text-right font-mono text-xs text-[#181715]">{product.dimensions}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#57534E]">Availability</dt>
              <dd className="text-right text-[#181715]">
                {product.stock > 0 ? `${product.stock} ready in atelier` : 'Crafted to order'}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#57534E]">White-Glove Lead Time</dt>
              <dd className="text-right text-[#181715]">{product.leadTime || '2–3 weeks'}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Client Reviews Section */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 border-t border-[#E5DFD5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B]">Verified Feedback</p>
            <h2 className="font-editorial text-3xl text-[#181715]">Client Reviews</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Share your experience with material quality, comfort, and white-glove installation.
            </p>

            <form onSubmit={handleReviewSubmit} className="p-6 bg-white border border-[#E5DFD5] space-y-4 mt-4">
              <h3 className="text-xs uppercase tracking-[0.14em] text-[#181715] font-medium">Write a Review</h3>

              <div>
                <label className="block text-xs text-[#57534E] mb-1.5">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= reviewRating ? 'fill-[#9A744B] text-[#9A744B]' : 'text-[#D5CEC3]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#57534E] mb-1">Headline</label>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Architectural presence and comfort"
                  className="w-full px-3 py-2 border border-[#E5DFD5] text-sm bg-[#F7F4EF] focus:outline-none focus:border-[#9A744B]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#57534E] mb-1">Commentary</label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How does this piece live in your space?"
                  className="w-full px-3 py-2 border border-[#E5DFD5] text-sm bg-[#F7F4EF] focus:outline-none focus:border-[#9A744B]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B] transition-colors disabled:opacity-50"
              >
                {user ? (submittingReview ? 'Publishing...' : 'Publish Review') : 'Sign In with Google to Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="p-8 bg-white border border-[#E5DFD5] text-sm text-[#57534E]">
                Be the first collector to share a detailed note on the {product.name}. Average atelier rating: {product.rating || 4.9} / 5 across {product.reviewCount || 18} residential installations.
              </div>
            ) : (
              reviews.map((rev) => (
                <article key={rev.id} className="p-6 bg-white border border-[#E5DFD5] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#181715]">{rev.title}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#9A744B] text-[#9A744B]" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#57534E] leading-relaxed">{rev.comment}</p>
                  <p className="text-xs text-[#8D867C] pt-1">By {rev.authorName} · Verified Collector</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 border-t border-[#E5DFD5]">
          <h2 className="font-editorial text-3xl text-[#181715] mb-8">Complementary Pieces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};
