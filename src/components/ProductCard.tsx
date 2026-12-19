import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Scale, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types/index.ts';
import { StudioImage } from './StudioImage.tsx';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted, toggleCompare, compareIds, setQuickViewProduct } = useStore();
  const wishlisted = isWishlisted(product.id);
  const compared = compareIds.includes(product.id);

  return (
    <article className="group flex flex-col bg-[#F7F4EF] transition-transform duration-300 hover:-translate-y-0.5">
      {/* Image Frame */}
      <div className="relative overflow-hidden border border-[#E5DFD5] bg-[#EFEAE1]">
        <Link to={`/product/${product.slug}`} className="block">
          <StudioImage
            src={product.imageUrl}
            alt={product.name}
            imagePosition={product.imagePosition}
            aspectClass="aspect-[4/3]"
            label={product.name}
          />
        </Link>

        {/* Subtle Top-Right Action Bar on Hover / Touch */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
            className={`w-9 h-9 flex items-center justify-center border transition-colors ${
              wishlisted
                ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                : 'bg-[#F7F4EF]/95 text-[#181715] border-[#E5DFD5] hover:border-[#181715]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(product)}
            aria-label="Compare Piece"
            title="Compare Piece"
            className={`w-9 h-9 flex items-center justify-center border transition-colors ${
              compared
                ? 'bg-[#9A744B] text-white border-[#9A744B]'
                : 'bg-[#F7F4EF]/95 text-[#181715] border-[#E5DFD5] hover:border-[#181715]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick View"
            title="Quick View"
            className="w-9 h-9 flex items-center justify-center bg-[#F7F4EF]/95 text-[#181715] border border-[#E5DFD5] hover:border-[#181715] transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Add Bottom Bar on Hover */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-200 hidden sm:block">
          <button
            type="button"
            onClick={() => addToCart(product, product.colors[0], 1)}
            disabled={product.stock <= 0}
            className="w-full py-2.5 bg-[#181715]/95 text-[#F7F4EF] text-[11px] uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-[#9A744B] transition-colors disabled:opacity-50"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock > 0 ? 'Add to Bag' : 'Made to Order'}
          </button>
        </div>
      </div>

      {/* Metadata & Pricing */}
      <div className="pt-4 flex flex-col flex-1 justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.1em] uppercase text-[#57534E]">
            <span className="truncate">{product.category}</span>
            {product.has3dModel && (
              <span className="text-[#9A744B] shrink-0">3D Studio</span>
            )}
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block text-base font-medium text-[#181715] hover:text-[#9A744B] transition-colors leading-snug"
          >
            {product.name}
          </Link>
          <p className="mt-1 text-xs text-[#57534E] truncate">{product.material}</p>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-[#E5DFD5]/70">
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-sm font-medium text-[#181715]">
              ${product.price.toLocaleString()}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-[#8D867C] line-through">
                ${product.compareAtPrice.toLocaleString()}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5" aria-label="Available Finishes">
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="w-3 h-3 rounded-full border border-[#D5CEC3]"
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
};
