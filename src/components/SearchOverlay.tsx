import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StudioImage } from './StudioImage.tsx';

export const SearchOverlay: React.FC = () => {
  const { searchOpen, setSearchOpen, products } = useStore();
  const [queryText, setQueryText] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    if (searchOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter((p) => {
        const haystack = `${p.name} ${p.category} ${p.collection} ${p.material} ${p.primaryColor} ${p.description}`.toLowerCase();
        return q.split(/\s+/).every((term) => haystack.includes(term));
      })
      .slice(0, 8);
  }, [queryText, products]);

  if (!searchOpen) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(queryText.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#181715]/55 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div className="w-full max-w-3xl bg-[#F7F4EF] border border-[#E5DFD5] shadow-2xl overflow-hidden">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 px-6 py-4 border-b border-[#E5DFD5] bg-white">
          <Search className="w-4 h-4 text-[#57534E]" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search travertine tables, bouclé sofas, walnut chairs, alabaster lighting..."
            className="flex-1 bg-transparent text-sm text-[#181715] placeholder-[#8D867C] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close Search"
            className="p-1.5 text-[#57534E] hover:text-[#181715]"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        <div className="p-6 max-h-[65vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase tracking-[0.14em] text-[#57534E]">
              {queryText.trim() ? `${results.length} matching pieces` : 'Curated Highlights'}
            </span>
            {queryText.trim() && (
              <button
                type="button"
                onClick={handleSearchSubmit}
                className="text-xs uppercase tracking-[0.12em] text-[#9A744B] hover:text-[#181715] flex items-center gap-1"
              >
                View all in Shop <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {results.length === 0 ? (
            <p className="text-sm text-[#57534E] py-8 text-center">
              No pieces matched "{queryText}". Try searching by material (travertine, walnut, alabaster) or category.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {results.map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-3.5 p-2 border border-transparent hover:border-[#E5DFD5] hover:bg-white transition-colors"
                >
                  <div className="w-20 shrink-0 border border-[#E5DFD5]">
                    <StudioImage
                      src={item.imageUrl}
                      alt={item.name}
                      imagePosition={item.imagePosition}
                      aspectClass="aspect-[4/3]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-[#57534E] truncate">{item.category}</p>
                    <p className="text-sm font-medium text-[#181715] truncate">{item.name}</p>
                    <p className="text-xs font-mono tabular-nums text-[#9A744B] mt-0.5">${item.price.toLocaleString()}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
