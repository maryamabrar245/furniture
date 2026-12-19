import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, ShoppingBag, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StudioImage } from '../components/StudioImage.tsx';

interface AssistantResponse {
  mode: 'live' | 'demo';
  demoNotice?: string;
  summary: string;
  architecturalNotes: string[];
  recommendedProductIds: string[];
  rationales: Record<string, string>;
  estimatedTotal: number;
}

const ROOM_TYPES = ['Living Room', 'Dining Room', 'Bedroom', 'Home Office / Studio', 'Entryway / Gallery'];
const DESIGN_STYLES = ['Quiet Minimalist', 'Warm Brutalist', 'Mid-Century Atelier', 'Parisian Modern'];

export const RoomAssistantPage: React.FC = () => {
  const { products, addToCart, addToast } = useStore();
  const [roomType, setRoomType] = useState(ROOM_TYPES[0]);
  const [designStyle, setDesignStyle] = useState(DESIGN_STYLES[0]);
  const [budget, setBudget] = useState<number>(8500);
  const [roomDimensions, setRoomDimensions] = useState('5.5m × 4.2m');
  const [notes, setNotes] = useState('South-facing natural light, oak flooring');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AssistantResponse | null>(null);

  const recommendedProducts = useMemo(() => {
    if (!result) return [];
    return result.recommendedProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [result, products]);

  const handleCurate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/room-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomType,
          designStyle,
          budget,
          roomDimensions,
          notes,
          catalog: products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.price,
            material: p.material,
            dimensions: p.dimensions,
            primaryColor: p.primaryColor,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate room recommendation.');
      }
      setResult(data as AssistantResponse);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Room Stylist.';
      setErrorMsg(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddEnsemble = () => {
    recommendedProducts.forEach((prod) => {
      addToCart(prod, prod.colors[0], 1);
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#F7F4EF] min-h-screen"
    >
      <div className="border-b border-[#E5DFD5] bg-[#EFEAE1]/60">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12 lg:py-16">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Spatial Curation</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#181715]">AI Room Stylist</h1>
          <p className="text-sm text-[#57534E] mt-3 max-w-2xl leading-relaxed">
            Specify your room architecture, aesthetic sensibility, and investment target. Our interior architect system composes a cohesive MAISONÉ furniture ensemble proportioned to your space.
          </p>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Form Panel */}
        <form onSubmit={handleCurate} className="lg:col-span-5 bg-white border border-[#E5DFD5] p-6 sm:p-8 space-y-6 self-start">
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#57534E] mb-2">Room Type</label>
            <div className="grid grid-cols-2 gap-2">
              {ROOM_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setRoomType(type)}
                  className={`px-3 py-2.5 text-xs text-left border transition-colors ${
                    roomType === type
                      ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                      : 'border-[#E5DFD5] text-[#181715] hover:border-[#9A744B]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#57534E] mb-2">Design Direction</label>
            <div className="grid grid-cols-2 gap-2">
              {DESIGN_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setDesignStyle(style)}
                  className={`px-3 py-2.5 text-xs text-left border transition-colors ${
                    designStyle === style
                      ? 'bg-[#181715] text-[#F7F4EF] border-[#181715]'
                      : 'border-[#E5DFD5] text-[#181715] hover:border-[#9A744B]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase tracking-[0.14em] text-[#57534E]">Target Budget</label>
              <span className="font-mono text-sm tabular-nums text-[#9A744B]">${budget.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={1500}
              max={20000}
              step={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[#181715]"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#8D867C] mt-1">
              <span>$1,500</span>
              <span>$20,000</span>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#57534E] mb-1.5">
              Room Dimensions (Optional)
            </label>
            <input
              type="text"
              value={roomDimensions}
              onChange={(e) => setRoomDimensions(e.target.value)}
              placeholder="e.g., 5.5m × 4.2m"
              className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#57534E] mb-1.5">
              Architectural Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Flooring finish, daylight orientation, seating capacity..."
              className="w-full px-3.5 py-2.5 border border-[#E5DFD5] bg-[#F7F4EF] text-sm focus:outline-none focus:border-[#9A744B]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-[#9A744B] transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Composing Room Scheme...' : 'Generate Room Curation'}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-6">
          {errorMsg && (
            <div className="p-5 border border-[#9E473D] bg-[#FBF2F1] text-sm text-[#7A2E25]">
              {errorMsg}
            </div>
          )}

          {!result && !loading && (
            <div className="border border-[#E5DFD5] bg-white p-10 text-center space-y-3">
              <p className="text-xs uppercase tracking-[0.16em] text-[#9A744B]">Ready for Specification</p>
              <h2 className="font-editorial text-3xl text-[#181715]">Tailored Spatial Composition</h2>
              <p className="text-sm text-[#57534E] max-w-md mx-auto leading-relaxed">
                Select your room parameters on the left to receive a curated ensemble of MAISONÉ furniture pieces, material notes, and a budget breakdown.
              </p>
            </div>
          )}

          {loading && (
            <div className="border border-[#E5DFD5] bg-white p-10 space-y-4 animate-pulse">
              <div className="h-4 w-1/3 bg-[#E5DFD5]" />
              <div className="h-8 w-3/4 bg-[#E5DFD5]" />
              <div className="h-24 w-full bg-[#EFEAE1]" />
            </div>
          )}

          {result && !loading && (
            <div className="space-y-6">
              {result.mode === 'demo' && result.demoNotice && (
                <div className="px-4 py-3 bg-[#EFEAE1] border border-[#D5CEC3] text-xs text-[#57534E]">
                  <strong className="text-[#181715] uppercase tracking-wider mr-2">Demo Mode</strong>
                  {result.demoNotice}
                </div>
              )}

              <div className="bg-white border border-[#E5DFD5] p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD5] pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#9A744B]">
                      {result.mode === 'live' ? 'Live Gemini Architectural Curation' : 'Atelier Demo Curation'}
                    </p>
                    <h2 className="font-editorial text-3xl text-[#181715] mt-1">
                      {designStyle} · {roomType}
                    </h2>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <span className="text-[11px] uppercase tracking-wider text-[#57534E] block">Ensemble Total</span>
                    <span className="text-2xl text-[#181715]">${result.estimatedTotal.toLocaleString()}</span>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#181715] leading-relaxed">{result.summary}</p>

                <ul className="space-y-2 pt-2 border-t border-[#E5DFD5]">
                  {result.architecturalNotes.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#57534E]">
                      <Check className="w-4 h-4 text-[#9A744B] shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>

                {recommendedProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAddEnsemble}
                    className="w-full py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.15em] flex items-center justify-center gap-2 hover:bg-[#9A744B] transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Add Complete Ensemble ({recommendedProducts.length} Pieces) to Bag
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {recommendedProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="bg-white border border-[#E5DFD5] p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center"
                  >
                    <Link to={`/product/${prod.slug}`} className="sm:col-span-4 border border-[#E5DFD5]">
                      <StudioImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        imagePosition={prod.imagePosition}
                        aspectClass="aspect-[4/3]"
                      />
                    </Link>

                    <div className="sm:col-span-8 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[#9A744B]">{prod.category}</p>
                          <Link
                            to={`/product/${prod.slug}`}
                            className="font-editorial text-2xl text-[#181715] hover:text-[#9A744B]"
                          >
                            {prod.name}
                          </Link>
                        </div>
                        <span className="font-mono tabular-nums text-base text-[#181715]">
                          ${prod.price.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] leading-relaxed">
                        {result.rationales[prod.id] || prod.description}
                      </p>
                      <div className="pt-2 flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => addToCart(prod, prod.colors[0], 1)}
                          className="text-xs uppercase tracking-[0.14em] text-[#181715] hover:text-[#9A744B] underline underline-offset-4"
                        >
                          Add to Bag
                        </button>
                        <Link
                          to={`/product/${prod.slug}`}
                          className="text-xs uppercase tracking-[0.14em] text-[#57534E] hover:text-[#181715] inline-flex items-center gap-1"
                        >
                          Inspect 3D <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
