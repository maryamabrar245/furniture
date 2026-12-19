import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Heart, Image as ImageIcon, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { Product3DViewer } from './Product3DViewer.tsx';
import { StudioImage } from './StudioImage.tsx';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [mode, setMode] = useState<'photo' | '3d'>('photo');

  useEffect(() => {
    setSelectedColorIndex(0);
    setMode('photo');
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;

  const activeColor = quickViewProduct.colors[selectedColorIndex] || quickViewProduct.colors[0];
  const wishlisted = isWishlisted(quickViewProduct.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181715]/55">
      <div className="relative w-full max-w-4xl bg-[#F7F4EF] border border-[#E5DFD5] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh]">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close Quick View"
          className="absolute top-4 right-4 z-20 w-9 h-9 bg-[#F7F4EF] border border-[#E5DFD5] flex items-center justify-center text-[#181715] hover:border-[#181715]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Visual Column */}
        <div className="md:col-span-7 bg-[#EFEAE1] relative flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#E5DFD5]">
          {mode === 'photo' ? (
            <StudioImage
              src={quickViewProduct.imageUrl}
              alt={quickViewProduct.name}
              imagePosition={quickViewProduct.imagePosition}
              aspectClass="aspect-[4/3] md:h-full md:aspect-auto"
              label={quickViewProduct.name}
            />
          ) : (
            <Product3DViewer
              modelType={quickViewProduct.modelType}
              productName={quickViewProduct.name}
              colors={quickViewProduct.colors}
              selectedColor={activeColor}
              onSelectColor={(c) => {
                const idx = quickViewProduct.colors.findIndex((item) => item.name === c.name);
                if (idx >= 0) setSelectedColorIndex(idx);
              }}
              heightClass="h-[340px] md:h-[460px]"
            />
          )}

          {quickViewProduct.has3dModel && (
            <div className="p-3 bg-[#F7F4EF] border-t border-[#E5DFD5] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMode('photo')}
                className={`flex-1 py-2 text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 border ${
                  mode === 'photo' ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]' : 'border-[#E5DFD5] text-[#57534E]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Photograph
              </button>
              <button
                type="button"
                onClick={() => setMode('3d')}
                className={`flex-1 py-2 text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 border ${
                  mode === '3d' ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]' : 'border-[#E5DFD5] text-[#57534E]'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                3D Studio View
              </button>
            </div>
          )}
        </div>

        {/* Details Column */}
        <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-4">
            <div className="text-xs uppercase tracking-[0.14em] text-[#9A744B]">
              {quickViewProduct.collection} · {quickViewProduct.category}
            </div>
            <h3 className="font-editorial text-3xl text-[#181715] leading-tight">
              {quickViewProduct.name}
            </h3>
            <p className="text-xl font-mono tabular-nums text-[#181715]">
              ${quickViewProduct.price.toLocaleString()}
            </p>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {quickViewProduct.description}
            </p>

            <div className="pt-2 space-y-2 text-xs text-[#57534E] border-t border-[#E5DFD5]">
              <p><strong className="text-[#181715] font-medium">Materials:</strong> {quickViewProduct.material}</p>
              <p><strong className="text-[#181715] font-medium">Dimensions:</strong> <span className="font-mono">{quickViewProduct.dimensions}</span></p>
            </div>

            {/* Color Selector */}
            <div className="pt-2">
              <p className="text-xs uppercase tracking-[0.12em] text-[#57534E] mb-2">
                Finish: <span className="text-[#181715]">{activeColor?.name}</span>
              </p>
              <div className="flex items-center gap-2.5">
                {quickViewProduct.colors.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColorIndex(idx)}
                    title={c.name}
                    className={`w-7 h-7 rounded-full border transition-transform ${
                      idx === selectedColorIndex ? 'border-[#181715] ring-2 ring-[#9A744B] ring-offset-2' : 'border-[#D5CEC3]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#E5DFD5] space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  addToCart(quickViewProduct, activeColor, 1);
                  setQuickViewProduct(null);
                }}
                className="flex-1 py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:bg-[#9A744B] transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Add to Bag
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(quickViewProduct)}
                aria-label="Toggle Wishlist"
                className={`w-12 border flex items-center justify-center transition-colors ${
                  wishlisted ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]' : 'border-[#E5DFD5] text-[#181715] hover:border-[#181715]'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <Link
              to={`/product/${quickViewProduct.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="block w-full py-2.5 text-center text-xs uppercase tracking-[0.14em] text-[#57534E] hover:text-[#181715] underline underline-offset-4"
            >
              View Full Architectural Dossier
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
