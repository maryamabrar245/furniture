import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StudioImage } from '../components/StudioImage.tsx';

export const ComparePage: React.FC = () => {
  const { products, compareIds, toggleCompare, clearCompare, addToCart } = useStore();

  const comparedProducts = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF] min-h-screen"
    >
      <div className="border-b border-[#E5DFD5] bg-[#EFEAE1]/60">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Specification Matrix</p>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715]">Compare Pieces</h1>
          </div>
          {comparedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs uppercase tracking-[0.14em] text-[#57534E] hover:text-[#181715] underline underline-offset-4 self-start sm:self-auto"
            >
              Clear Comparison
            </button>
          )}
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
        {comparedProducts.length === 0 ? (
          <div className="bg-white border border-[#E5DFD5] p-12 text-center space-y-4">
            <h2 className="font-editorial text-3xl text-[#181715]">No pieces selected for comparison</h2>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Select the Compare icon on up to three pieces across the Shop catalogue to inspect dimensions, materials, and pricing side by side.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] hover:bg-[#9A744B] transition-colors"
            >
              Browse Pieces <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto bg-white border border-[#E5DFD5]">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DFD5]">
                  <th className="p-5 w-48 text-xs uppercase tracking-[0.14em] text-[#57534E] font-medium align-top">
                    Specification
                  </th>
                  {comparedProducts.map((product) => (
                    <th key={product.id} className="p-5 border-l border-[#E5DFD5] align-top">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <Link
                            to={`/product/${product.slug}`}
                            className="font-editorial text-2xl text-[#181715] hover:text-[#9A744B]"
                          >
                            {product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleCompare(product)}
                            aria-label={`Remove ${product.name}`}
                            className="text-[#8D867C] hover:text-[#181715]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <Link to={`/product/${product.slug}`} className="block border border-[#E5DFD5]">
                          <StudioImage
                            src={product.imageUrl}
                            alt={product.name}
                            imagePosition={product.imagePosition}
                            aspectClass="aspect-[4/3]"
                          />
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD5] text-sm">
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Price</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5] font-mono tabular-nums font-medium">
                      ${p.price.toLocaleString()}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Category</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5] text-[#181715]">{p.category}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Materials</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5] text-[#57534E]">{p.material}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Dimensions</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5] font-mono text-xs text-[#181715]">
                      {p.dimensions}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Net Weight</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5] font-mono text-xs text-[#181715]">
                      {p.weightKg ? `${p.weightKg} kg` : '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Finishes</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5]">
                      <div className="flex flex-wrap gap-2">
                        {p.colors.map((c) => (
                          <span key={c.name} className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
                            <span className="w-3 h-3 rounded-full border border-[#D5CEC3]" style={{ backgroundColor: c.hex }} />
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 text-xs uppercase tracking-wider text-[#57534E]">Lead Time</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5] text-xs text-[#57534E]">
                      {p.leadTime || '2–3 weeks'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5" />
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-5 border-l border-[#E5DFD5]">
                      <button
                        type="button"
                        onClick={() => addToCart(p, p.colors[0], 1)}
                        className="w-full py-3 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:bg-[#9A744B] transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" /> Add to Bag
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};
