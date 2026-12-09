import { useEffect, useState } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { PROJECT_VISUALS } from './data/projectData';
import VisionPark3DScene from './components/VisionPark3DScene';
import ResidencePlans from './components/ResidencePlans';
import LocationSection from './components/LocationSection';
import InquiryModal from './components/InquiryModal';

export default function App() {
  const [activeVisualId, setActiveVisualId] = useState<string>(PROJECT_VISUALS[0].id);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const heroVisual = PROJECT_VISUALS[0];
  const selectedGalleryVisual =
    PROJECT_VISUALS.find((v) => v.id === activeVisualId) ?? PROJECT_VISUALS[0];

  return (
    <div className="min-h-screen relative text-[#F3F1EC]">
      {/* Fixed blurred architectural project backdrop visible softly beneath glass layers */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#07090A]"
        aria-hidden="true"
      >
        <img
          src="/assets/aistudio/image_b9b81769.png"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-110 blur-2xl md:blur-3xl opacity-[0.26] saturate-[0.85]"
        />
        {/* Ambient architectural light bloom + deep obsidian scrim for contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 18% 12%, rgba(200, 169, 119, 0.14) 0%, transparent 62%), radial-gradient(ellipse 65% 50% at 85% 42%, rgba(82, 124, 156, 0.14) 0%, transparent 60%), linear-gradient(180deg, rgba(8, 10, 11, 0.72) 0%, rgba(11, 13, 14, 0.56) 48%, rgba(7, 9, 10, 0.88) 100%)',
          }}
        />
      </div>

      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#0B0D0E]/60 backdrop-blur-2xl border-b border-white/14 shadow-[inset_0_-1px_0_0_rgba(255,255,255,0.06)]">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-2xl font-medium tracking-wide text-[#F3F1EC] whitespace-nowrap shrink-0"
          >
            Vision Park
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#F3F1EC]/75"
            aria-label="Үндсэн цэс"
          >
            <a
              href="#gallery"
              className="hover:text-[#F3F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Төслийн зураг
            </a>
            <a
              href="#model-3d"
              className="hover:text-[#F3F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              3D загвар
            </a>
            <a
              href="#residences"
              className="hover:text-[#F3F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Талбай
            </a>
            <a
              href="#location"
              className="hover:text-[#F3F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Байршил
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#C8A977] text-[#0B0D0E] text-xs font-semibold tracking-wide hover:bg-[#D7BA8C] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_20px_-6px_rgba(200,169,119,0.5)]"
            >
              Холбогдох
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Section 1: Hero Showcase — Primary Project Render */}
        <section className="pt-8 md:pt-12 pb-16 md:pb-24">
          <div className="max-w-[1200px] mx-auto px-6 md:px-10">
            <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden luxury-glass luxury-glass-shine">
              <img
                src={heroVisual.src}
                alt="Vision Park төслийн үндсэн гадна төрх"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              {/* Measured contrast scrim for crisp legibility on obsidian glass theme */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#07090A]/92 via-[#0B0D0E]/35 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 md:p-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium text-[#C8A977] tracking-wide mb-2">
                    Өндөр зэрэглэлийн орон сууцны төсөл
                  </p>
                  <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight text-[#F3F1EC] leading-[1.05]">
                    Vision Park
                  </h1>
                  <p className="mt-3 text-sm sm:text-base text-[#F3F1EC]/85 max-w-lg leading-relaxed">
                    Байгалийн цэцэрлэгт хүрээлэн, тайван орчин болон орчин үеийн
                    архитектурын төгс зохицол.
                  </p>
                </div>

                <a
                  href="#model-3d"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F3F1EC]/95 backdrop-blur-md text-[#0B0D0E] text-xs font-semibold tracking-wide hover:bg-[#C8A977] transition-colors whitespace-nowrap shrink-0 self-start md:self-end shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)]"
                >
                  <span>3D загвар үзэх</span>
                  <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Architectural Visuals Gallery */}
        <section id="gallery" className="pb-20 md:pb-28">
          <div className="max-w-[1200px] mx-auto px-6 md:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-xs font-medium text-[#C8A977] tracking-wide mb-2">
                  Үндсэн төслийн зураг
                </p>
                <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#F3F1EC]">
                  Төслийн ерөнхий төрх
                </h2>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-1 p-1 luxury-glass-subtle rounded-lg self-start md:self-auto"
                role="tablist"
                aria-label="Төслийн зураглалууд"
              >
                {PROJECT_VISUALS.map((visual) => (
                  <button
                    key={visual.id}
                    type="button"
                    role="tab"
                    aria-selected={activeVisualId === visual.id}
                    onClick={() => setActiveVisualId(visual.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeVisualId === visual.id
                        ? 'bg-[#C8A977] text-[#0B0D0E] font-semibold'
                        : 'text-[#F3F1EC]/75 hover:text-[#F3F1EC]'
                    }`}
                  >
                    {visual.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-8 rounded-xl overflow-hidden luxury-glass luxury-glass-shine aspect-video">
                <img
                  src={selectedGalleryVisual.src}
                  alt={selectedGalleryVisual.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-4 luxury-glass luxury-glass-shine rounded-xl p-6 md:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#C8A977] font-medium tracking-wide mb-2">
                    {selectedGalleryVisual.label}
                  </p>
                  <h3 className="font-display text-2xl md:text-3xl font-medium text-[#F3F1EC] mb-3">
                    {selectedGalleryVisual.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#F3F1EC]/78">
                    {selectedGalleryVisual.caption}
                  </p>
                </div>

                {/* Clean 3x2 thumbnail switcher for all 6 project views */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-6 mt-6 border-t border-white/12">
                  {PROJECT_VISUALS.map((item) => {
                    const isActive = item.id === selectedGalleryVisual.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveVisualId(item.id)}
                        className={`text-left rounded-lg overflow-hidden border transition-colors cursor-pointer bg-white/[0.04] backdrop-blur-md ${
                          isActive
                            ? 'border-[#C8A977]'
                            : 'border-white/12 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-[#0B0D0E]/60">
                          <img
                            src={item.src}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-2 py-1.5 bg-[#0B0D0E]/65 text-[11px] font-medium text-[#F3F1EC] truncate">
                          {item.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive 3D Architectural Scale Model */}
        <section
          id="model-3d"
          className="py-20 md:py-28 border-t border-white/12 bg-[#0B0D0E]/38 backdrop-blur-sm"
        >
          <div className="max-w-[1200px] mx-auto px-6 md:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-medium text-[#C8A977] tracking-wide mb-2">
                  3D Архитектур
                </p>
                <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#F3F1EC]">
                  Интерактив 3D загвар
                </h2>
              </div>
              <p className="text-sm text-[#F3F1EC]/75 max-w-md">
                Төслийн үндсэн хоёр барилга, шатласан стилобат болон цэцэрлэгт
                хүрээлэнгийн төлөвлөлтийг 360 хэм эргүүлж харна уу.
              </p>
            </div>

            <VisionPark3DScene />
          </div>
        </section>

        {/* Section 3: Preliminary m² Options */}
        <ResidencePlans />

        {/* Section 4: Location Showcase */}
        <LocationSection />
      </main>

      {/* Quiet Editorial Glass Footer */}
      <footer className="border-t border-white/12 py-10 bg-[#07090A]/70 backdrop-blur-xl">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-display text-xl font-medium tracking-wide text-[#F3F1EC]">
              Vision Park
            </span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-[#F3F1EC]/65">
              Өндөр зэрэглэлийн орон сууцны төсөл
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#F3F1EC]/70">
            <a href="#gallery" className="hover:text-[#F3F1EC] transition-colors">
              Төслийн зураг
            </a>
            <a href="#model-3d" className="hover:text-[#F3F1EC] transition-colors">
              3D загвар
            </a>
            <a href="#residences" className="hover:text-[#F3F1EC] transition-colors">
              Талбай
            </a>
            <a href="#location" className="hover:text-[#F3F1EC] transition-colors">
              Байршил
            </a>
            <span className="text-[#F3F1EC]/45">© 2026 Vision Park</span>
          </div>
        </div>
      </footer>

      <InquiryModal open={inquiryOpen} onClose={() => setInquiryOpen(false)} />
    </div>
  );
}
