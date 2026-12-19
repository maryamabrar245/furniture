import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'popular';

const MATERIAL_FILTERS = ['All', 'Travertine', 'Bouclé', 'Walnut', 'Oak', 'Alabaster', 'Linen', 'Leather', 'Wool'];
const COLOR_FILTERS = ['All', 'Ivory', 'Oak', 'Walnut', 'Bronze', 'Travertine', 'Cognac', 'Charcoal'];

export const ShopPage: React.FC = () => {
  const { products, categories, loadingCatalog } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedMaterial, setSelectedMaterial] = useState('All');
  const [selectedColor, setSelectedColor] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number>(7000);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramQ = searchParams.get('q');
    if (paramCat) setSelectedCategory(paramCat);
    if (paramQ !== null) setSearchQuery(paramQ);
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (p.price > maxPrice) return false;
      if (selectedMaterial !== 'All') {
        const matMatch = p.material.toLowerCase().includes(selectedMaterial.toLowerCase());
        if (!matMatch) return false;
      }
      if (selectedColor !== 'All') {
        const colorHaystack = `${p.primaryColor} ${p.colors.map((c) => c.name).join(' ')}`.toLowerCase();
        if (!colorHaystack.includes(selectedColor.toLowerCase())) return false;
      }
      if (q) {
        const text = `${p.name} ${p.category} ${p.collection} ${p.material} ${p.primaryColor} ${p.description}`.toLowerCase();
        if (!q.split(/\s+/).every((word) => text.includes(word))) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => Number(b.newArrival) - Number(a.newArrival));
    }
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, searchQuery, selectedCategory, selectedMaterial, selectedColor, maxPrice, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedMaterial('All');
    setSelectedColor('All');
    setMaxPrice(7000);
    setSortBy('featured');
    setSearchParams({});
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedMaterial !== 'All' ||
    selectedColor !== 'All' ||
    maxPrice < 7000;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF] min-h-screen"
    >
      {/* Page Header */}
      <div className="border-b border-[#E5DFD5] bg-[#EFEAE1]/60">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12 lg:py-16">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Atelier Catalogue</p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715]">
              {selectedCategory === 'All' ? 'All Furniture & Objects' : selectedCategory}
            </h1>
            <p className="text-xs uppercase tracking-[0.14em] text-[#57534E] font-mono tabular-nums">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'Piece' : 'Pieces'} Available
            </p>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-6 border-b border-[#E5DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchParams({});
            }}
            className={`px-3.5 py-2 text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-[#181715] text-[#F7F4EF]'
                : 'border border-[#E5DFD5] bg-white text-[#57534E] hover:text-[#181715]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.name);
                setSearchParams({ category: cat.name });
              }}
              className={`px-3.5 py-2 text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
                selectedCategory === cat.name
                  ? 'bg-[#181715] text-[#F7F4EF]'
                  : 'border border-[#E5DFD5] bg-white text-[#57534E] hover:text-[#181715]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name or material..."
              aria-label="Search Catalogue"
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E5DFD5] text-xs text-[#181715] placeholder-[#8D867C] focus:outline-none focus:border-[#9A744B]"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden px-3.5 py-2 bg-white border border-[#E5DFD5] text-xs uppercase tracking-wider flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Refine
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort Products"
            className="px-3.5 py-2 bg-white border border-[#E5DFD5] text-xs uppercase tracking-wider text-[#181715] focus:outline-none focus:border-[#9A744B]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Sort: Most Popular</option>
            <option value="newest">Sort: New Arrivals</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar Filters */}
        <aside className={`lg:col-span-3 space-y-8 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
          {/* Price Filter */}
          <div className="pb-6 border-b border-[#E5DFD5]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-[0.14em] text-[#181715] font-medium">Maximum Price</h3>
              <span className="text-xs font-mono tabular-nums text-[#9A744B]">
                ${maxPrice.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={300}
              max={7000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#181715]"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#8D867C] mt-1">
              <span>$300</span>
              <span>$7,000+</span>
            </div>
          </div>

          {/* Material Filter */}
          <div className="pb-6 border-b border-[#E5DFD5]">
            <h3 className="text-xs uppercase tracking-[0.14em] text-[#181715] font-medium mb-3">Material</h3>
            <div className="flex flex-wrap gap-1.5">
              {MATERIAL_FILTERS.map((mat) => (
                <button
                  key={mat}
                  type="button"
                  onClick={() => setSelectedMaterial(mat)}
                  className={`px-2.5 py-1.5 text-xs transition-colors ${
                    selectedMaterial === mat
                      ? 'bg-[#181715] text-[#F7F4EF]'
                      : 'bg-white border border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
                  }`}
                >
                  {mat}
                </button>
              ))}
            </div>
          </div>

          {/* Tone / Color Filter */}
          <div className="pb-6 border-b border-[#E5DFD5]">
            <h3 className="text-xs uppercase tracking-[0.14em] text-[#181715] font-medium mb-3">Tone & Finish</h3>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_FILTERS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedColor(col)}
                  className={`px-2.5 py-1.5 text-xs transition-colors ${
                    selectedColor === col
                      ? 'bg-[#181715] text-[#F7F4EF]'
                      : 'bg-white border border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="w-full py-2.5 border border-[#181715] text-xs uppercase tracking-[0.14em] text-[#181715] hover:bg-[#181715] hover:text-[#F7F4EF] transition-colors flex items-center justify-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" /> Reset All Filters
            </button>
          )}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loadingCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-3 animate-pulse">
                  <div className="aspect-[4/3] bg-[#EFEAE1] border border-[#E5DFD5]" />
                  <div className="h-3 w-1/3 bg-[#E5DFD5]" />
                  <div className="h-5 w-3/4 bg-[#E5DFD5]" />
                  <div className="h-4 w-1/4 bg-[#E5DFD5]" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="border border-[#E5DFD5] bg-white p-12 text-center space-y-4">
              <h2 className="font-editorial text-3xl text-[#181715]">No pieces match your criteria</h2>
              <p className="text-sm text-[#57534E] max-w-md mx-auto">
                Try expanding your budget range or clearing active material filters to view the full collection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] hover:bg-[#9A744B] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
