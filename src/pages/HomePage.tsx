import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { STUDIO_IMAGES } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { StudioImage } from '../components/StudioImage.tsx';

type ShowcaseTab = 'featured' | 'bestsellers' | 'new';

const CLIENT_REVIEWS = [
  {
    name: 'Camille Laurent',
    role: 'Principal Architect, Studio Laurent Paris',
    quote:
      'We specified the Sorbonne Curved Sofa and Tivoli Dining Table for a Haussmann apartment renovation. Delivery arrived within three weeks with impeccable seam tailoring and stone honing.',
    piece: 'Sorbonne Curved Bouclé Sofa',
  },
  {
    name: 'Henrik Lindqvist',
    role: 'Residential Collector, Stockholm',
    quote:
      'The 3D studio preview gave us confidence on the walnut grain and saddle leather proportions before ordering. The Lyon chairs feel sculpted specifically for the human spine.',
    piece: 'Lyon Walnut & Saddle Lounge Chair',
  },
  {
    name: 'Elena Rostova',
    role: 'Interior Director, Atelier Vesper New York',
    quote:
      'Spanish alabaster lighting from MAISONÉ casts the exact warm evening luminescence our plaster residences demand. Zero glare, pure architectural stillness.',
    piece: 'Castille Alabaster Floor Lamp',
  },
];

export const HomePage: React.FC = () => {
  const { products, categories } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');

  const showcasedProducts = useMemo(() => {
    if (activeTab === 'featured') {
      return products.filter((p) => p.featured).slice(0, 6);
    }
    if (activeTab === 'bestsellers') {
      return products.filter((p) => p.bestSeller).slice(0, 6);
    }
    return products.filter((p) => p.newArrival).slice(0, 6);
  }, [products, activeTab]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="bg-[#F7F4EF]"
    >
      {/* 1. Storefront Hero */}
      <section className="relative min-h-[78vh] lg:min-h-[86vh] flex items-end overflow-hidden bg-[#181715]">
        <img
          src={STUDIO_IMAGES.heroLiving}
          alt="MAISONÉ sunlit architectural living room with curved ivory boucle sofa and fluted travertine coffee table"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#181715]/85 via-[#181715]/35 to-transparent" />

        <div className="relative z-10 w-full max-w-[1380px] mx-auto px-6 sm:px-8 pb-14 pt-24 lg:pb-20">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs uppercase tracking-[0.22em] text-[#E5D3BC]">
              Autumn / Winter Architectural Collection
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-7xl text-[#F7F4EF] leading-[1.03] tracking-tight">
              Spaces That Feel Like Home.
            </h1>
            <p className="text-sm sm:text-base text-[#E6DFD5] leading-relaxed max-w-xl">
              Sculptural furniture crafted from honed Roman travertine, Belgian wool bouclé, and solid oiled timber—engineered to age with quiet permanence.
            </p>
            <div className="pt-3 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="px-7 py-3.5 bg-[#F7F4EF] text-[#181715] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#9A744B] hover:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                Shop Now <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/room-assistant"
                className="px-6 py-3.5 border border-[#F7F4EF]/50 text-[#F7F4EF] text-xs uppercase tracking-[0.16em] hover:border-[#F7F4EF] hover:bg-[#F7F4EF]/10 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5D3BC]" />
                AI Room Stylist
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#E5DFD5]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Disciplines</p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#181715]">Shop by Category</h2>
          </div>
          <Link
            to="/shop"
            className="text-xs uppercase tracking-[0.14em] text-[#181715] hover:text-[#9A744B] inline-flex items-center gap-1.5 border-b border-[#181715] pb-0.5 self-start sm:self-auto"
          >
            View Complete Catalogue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="group block border border-[#E5DFD5] bg-white overflow-hidden transition-transform duration-300 hover:-translate-y-0.5"
            >
              <StudioImage
                src={cat.imageUrl}
                alt={cat.name}
                aspectClass="aspect-[4/3]"
                label={cat.name}
              />
              <div className="p-5 flex items-center justify-between gap-4 border-t border-[#E5DFD5]">
                <div className="min-w-0">
                  <h3 className="font-editorial text-2xl text-[#181715] group-hover:text-[#9A744B] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#57534E] mt-1 line-clamp-1">{cat.description}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#57534E] group-hover:text-[#9A744B] shrink-0 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Collections / Best Sellers / New Arrivals */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#E5DFD5]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Curation</p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#181715]">Signature Pieces</h2>
          </div>

          <div className="inline-flex items-center border border-[#E5DFD5] bg-[#EFEAE1] p-1 self-start md:self-auto">
            {(
              [
                { id: 'featured', label: 'Featured' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'new', label: 'New Arrivals' },
              ] as { id: ShowcaseTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-xs uppercase tracking-[0.13em] transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#181715] text-[#F7F4EF]'
                    : 'text-[#57534E] hover:text-[#181715]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {showcasedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-8 py-3.5 border border-[#181715] text-xs uppercase tracking-[0.16em] text-[#181715] hover:bg-[#181715] hover:text-[#F7F4EF] transition-colors"
          >
            Browse All {products.length} Pieces <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* 4. Brand Story Split Section */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#E5DFD5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-7 border border-[#E5DFD5] bg-[#EFEAE1]">
            <StudioImage
              src={STUDIO_IMAGES.craftsmanshipBed}
              alt="MAISONÉ smoked oak platform bed and travertine bedside craftsmanship"
              aspectClass="aspect-[4/3] lg:h-full lg:aspect-auto"
              className="lg:h-full"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between py-2 space-y-8">
            <div className="space-y-5">
              <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B]">Philosophy & Craft</p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-[#181715] leading-tight">
                Honest materials, shaped for quiet living.
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                Every MAISONÉ piece begins at the quarry or timber mill—selecting unfilled Roman travertine, kiln-dried American walnut, and undyed Belgian wool bouclé. Built with mortise-and-tenon joinery and hand-patinated bronze hardware, our furniture rejects seasonal ornament in favor of architectural longevity.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E5DFD5] font-mono tabular-nums">
              <div>
                <p className="text-2xl text-[#181715]">25 yr</p>
                <p className="text-[11px] font-sans uppercase tracking-wider text-[#57534E] mt-1">Frame Warranty</p>
              </div>
              <div>
                <p className="text-2xl text-[#181715]">100%</p>
                <p className="text-[11px] font-sans uppercase tracking-wider text-[#57534E] mt-1">FSC Timber</p>
              </div>
              <div>
                <p className="text-2xl text-[#181715]">14 d</p>
                <p className="text-[11px] font-sans uppercase tracking-wider text-[#57534E] mt-1">Home Trial</p>
              </div>
            </div>

            <div>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] hover:bg-[#9A744B] transition-colors"
              >
                Read Our Story <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Customer & Architect Reviews */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24">
        <div className="mb-12">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">In Residence</p>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#181715]">Architect & Collector Notes</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {CLIENT_REVIEWS.map((review) => (
            <blockquote
              key={review.name}
              className="p-7 bg-white border border-[#E5DFD5] flex flex-col justify-between gap-6"
            >
              <p className="font-editorial text-xl text-[#181715] leading-relaxed">
                “{review.quote}”
              </p>
              <footer className="pt-4 border-t border-[#E5DFD5]">
                <p className="text-sm font-medium text-[#181715]">{review.name}</p>
                <p className="text-xs text-[#57534E] mt-0.5">{review.role}</p>
                <p className="text-[11px] uppercase tracking-wider text-[#9A744B] mt-2">
                  Acquired: {review.piece}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </motion.div>
  );
};
