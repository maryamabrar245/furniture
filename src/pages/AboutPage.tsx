import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { STUDIO_IMAGES } from '../data/catalog.ts';
import { StudioImage } from '../components/StudioImage.tsx';

export const AboutPage: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="bg-[#F7F4EF]"
    >
      {/* Hero */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center border-b border-[#E5DFD5]">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A744B]">The House of MAISONÉ</p>
          <h1 className="font-editorial text-5xl sm:text-6xl text-[#181715] leading-[1.05]">
            Architecture for quiet rituals.
          </h1>
          <p className="text-base text-[#57534E] leading-relaxed">
            Founded between Paris and Milan, MAISONÉ designs architectural furniture and tactile interior objects stripped of transient ornament. Every silhouette is proportioned around natural daylight, honest joinery, and raw mineral surfaces that gain character across generations.
          </p>
        </div>

        <div className="lg:col-span-6 border border-[#E5DFD5]">
          <StudioImage
            src={STUDIO_IMAGES.travertineTable}
            alt="MAISONÉ Roman travertine architectural dining hall"
            aspectClass="aspect-[4/3]"
          />
        </div>
      </section>

      {/* Design Philosophy & Pillars */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24 border-b border-[#E5DFD5]">
        <div className="max-w-xl mb-14">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B] mb-2">Philosophy</p>
          <h2 className="font-editorial text-4xl text-[#181715]">Three Principles of Permanence</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <article className="bg-white border border-[#E5DFD5] p-8 space-y-4">
            <span className="font-mono text-xs text-[#9A744B]">01.</span>
            <h3 className="font-editorial text-3xl text-[#181715]">Unfilled Materiality</h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              We leave Roman travertine pores open, finish American walnut in breathable natural oil rather than synthetic lacquer, and weave undyed Belgian wool bouclé so every surface remains warm to the touch.
            </p>
          </article>

          <article className="bg-white border border-[#E5DFD5] p-8 space-y-4">
            <span className="font-mono text-xs text-[#9A744B]">02.</span>
            <h3 className="font-editorial text-3xl text-[#181715]">Structural Joinery</h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Kiln-dried hardwood chassis use traditional mortise-and-tenon joinery reinforced with sand-cast bronze hardware, allowing cushions and timber rails to outlast decades of daily use.
            </p>
          </article>

          <article className="bg-white border border-[#E5DFD5] p-8 space-y-4">
            <span className="font-mono text-xs text-[#9A744B]">03.</span>
            <h3 className="font-editorial text-3xl text-[#181715]">Small-Batch Provenance</h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Our alabaster shades are carved from single-quarry stone in Aragón, Spain, while ceramic vessels are hand-thrown in small numbered runs to eliminate overproduction waste.
            </p>
          </article>
        </div>
      </section>

      {/* Craftsmanship Editorial Split */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-7 border border-[#E5DFD5]">
          <StudioImage
            src={STUDIO_IMAGES.alabasterLamp}
            alt="Cast bronze and Spanish alabaster luminaire craftsmanship"
            aspectClass="aspect-[4/3] lg:h-full lg:aspect-auto"
            className="lg:h-full"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A744B]">Atelier & Trade</p>
          <h2 className="font-editorial text-4xl text-[#181715]">Designed for Residential & Architectural Projects</h2>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
            Whether curating a single reading corner or specifying an entire penthouse, our digital 3D Studio and AI Room Stylist bridge tactile European craftsmanship with precise spatial planning.
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              to="/shop"
              className="px-7 py-3.5 bg-[#181715] text-[#F7F4EF] text-xs uppercase tracking-[0.16em] hover:bg-[#9A744B] transition-colors inline-flex items-center gap-2"
            >
              Explore Collection <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/room-assistant"
              className="px-7 py-3.5 border border-[#181715] text-[#181715] text-xs uppercase tracking-[0.16em] hover:bg-[#EFEAE1] transition-colors"
            >
              Launch Room Stylist
            </Link>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
