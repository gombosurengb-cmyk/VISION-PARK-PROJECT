import { useState } from 'react';
import {
  RESIDENCE_AREAS,
  type AreaCategory,
  type ResidenceAreaOption,
} from '../data/projectData';

const FILTER_TABS: Array<{ id: AreaCategory; label: string }> = [
  { id: 'all', label: 'Бүгд' },
  { id: '2', label: '2 өрөө' },
  { id: '3', label: '3 өрөө' },
  { id: '4', label: '4 өрөө' },
  { id: 'penthouse', label: 'Пентхаус' },
];

function ArchitecturalFloorSilhouette({
  variant,
}: {
  variant: ResidenceAreaOption['layoutVariant'];
}) {
  return (
    <svg
      viewBox="0 0 420 300"
      className="w-full h-auto max-h-[320px]"
      role="img"
      aria-label="Орон зайн ерөнхий төлөвлөлтийн бүдүүвч"
    >
      <defs>
        <pattern
          id="archGridDark"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke="#F3F1EC"
            strokeOpacity="0.06"
            strokeWidth="0.75"
          />
        </pattern>
        <pattern
          id="terraceHatchDark"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="8"
            stroke="#C8A977"
            strokeOpacity="0.32"
            strokeWidth="1"
          />
        </pattern>
      </defs>

      <rect x="0" y="0" width="420" height="300" fill="url(#archGridDark)" rx="4" />

      {variant === 'compact' && (
        <g>
          <rect
            x="68"
            y="46"
            width="284"
            height="208"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.85"
            strokeWidth="2.2"
          />
          <rect
            x="68"
            y="46"
            width="174"
            height="208"
            fill="#1A1E21"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="68"
            y="222"
            width="174"
            height="32"
            fill="url(#terraceHatchDark)"
            stroke="#C8A977"
            strokeWidth="1.2"
          />
          <rect
            x="242"
            y="46"
            width="110"
            height="136"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="242"
            y="182"
            width="110"
            height="72"
            fill="#1A1E21"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line x1="88" y1="254" x2="222" y2="254" stroke="#C8A977" strokeWidth="3.5" />
          <line x1="262" y1="46" x2="332" y2="46" stroke="#C8A977" strokeWidth="3.5" />

          <text x="155" y="138" textAnchor="middle" fill="#F3F1EC" fontSize="12" fontWeight="500">
            Зочны хэсэг
          </text>
          <text x="297" y="118" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="11">
            Унтлагын өрөө
          </text>
          <text x="155" y="242" textAnchor="middle" fill="#C8A977" fontSize="10">
            Лоож
          </text>
        </g>
      )}

      {variant === 'corner' && (
        <g>
          <path
            d="M 56 50 H 364 V 210 H 254 V 252 H 56 Z"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.85"
            strokeWidth="2.2"
          />
          <rect
            x="56"
            y="50"
            width="198"
            height="202"
            fill="#1A1E21"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="254"
            y="50"
            width="110"
            height="160"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line x1="56" y1="74" x2="56" y2="230" stroke="#C8A977" strokeWidth="3.5" />
          <line x1="76" y1="252" x2="234" y2="252" stroke="#C8A977" strokeWidth="3.5" />
          <line x1="364" y1="72" x2="364" y2="190" stroke="#C8A977" strokeWidth="3.5" />

          <text x="155" y="150" textAnchor="middle" fill="#F3F1EC" fontSize="12" fontWeight="500">
            Булангийн зочны орон зай
          </text>
          <text x="309" y="134" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="11">
            Мастер өрөө
          </text>
        </g>
      )}

      {variant === 'terrace' && (
        <g>
          <rect
            x="48"
            y="42"
            width="324"
            height="172"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.85"
            strokeWidth="2.2"
          />
          <rect
            x="48"
            y="214"
            width="324"
            height="44"
            fill="url(#terraceHatchDark)"
            stroke="#C8A977"
            strokeWidth="1.6"
          />
          <rect
            x="146"
            y="42"
            width="128"
            height="172"
            fill="#1A1E21"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="48"
            y="42"
            width="98"
            height="172"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="274"
            y="42"
            width="98"
            height="172"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line x1="158" y1="214" x2="262" y2="214" stroke="#C8A977" strokeWidth="3.5" />

          <text x="210" y="130" textAnchor="middle" fill="#F3F1EC" fontSize="12" fontWeight="500">
            Зочны танхим
          </text>
          <text x="97" y="130" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="11">
            Унтлагын өрөө
          </text>
          <text x="323" y="130" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="11">
            Унтлагын өрөө
          </text>
          <text x="210" y="240" textAnchor="middle" fill="#C8A977" fontSize="11" fontWeight="500">
            Задгай террас
          </text>
        </g>
      )}

      {variant === 'grand' && (
        <g>
          <rect
            x="44"
            y="38"
            width="332"
            height="224"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.85"
            strokeWidth="2.2"
          />
          <rect
            x="142"
            y="38"
            width="136"
            height="224"
            fill="#1A1E21"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="44"
            y="38"
            width="98"
            height="112"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="44"
            y="150"
            width="98"
            height="112"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="278"
            y="38"
            width="98"
            height="224"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line x1="154" y1="262" x2="266" y2="262" stroke="#C8A977" strokeWidth="3.5" />
          <line x1="44" y1="58" x2="44" y2="242" stroke="#C8A977" strokeWidth="3.5" />
          <line x1="376" y1="58" x2="376" y2="242" stroke="#C8A977" strokeWidth="3.5" />

          <text x="210" y="152" textAnchor="middle" fill="#F3F1EC" fontSize="12" fontWeight="500">
            Төв зочны хэсэг
          </text>
          <text x="93" y="96" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="10.5">
            Унтлагын өрөө
          </text>
          <text x="93" y="208" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="10.5">
            Унтлагын өрөө
          </text>
          <text x="327" y="152" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="10.5">
            Мастер жигүүр
          </text>
        </g>
      )}

      {variant === 'penthouse' && (
        <g>
          <rect
            x="34"
            y="30"
            width="352"
            height="240"
            fill="url(#terraceHatchDark)"
            stroke="#C8A977"
            strokeWidth="1.5"
          />
          <rect
            x="64"
            y="56"
            width="292"
            height="178"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.85"
            strokeWidth="2.2"
          />
          <rect
            x="146"
            y="56"
            width="128"
            height="178"
            fill="#1A1E21"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="64"
            y="56"
            width="82"
            height="178"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <rect
            x="274"
            y="56"
            width="82"
            height="178"
            fill="#131618"
            stroke="#F3F1EC"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line x1="84" y1="234" x2="336" y2="234" stroke="#C8A977" strokeWidth="3.5" />
          <line x1="84" y1="56" x2="336" y2="56" stroke="#C8A977" strokeWidth="3.5" />

          <text x="210" y="148" textAnchor="middle" fill="#F3F1EC" fontSize="12" fontWeight="500">
            Панорамик танхим
          </text>
          <text x="105" y="148" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="10.5">
            Хувийн жигүүр
          </text>
          <text x="315" y="148" textAnchor="middle" fill="#F3F1EC" fillOpacity="0.8" fontSize="10.5">
            Мастер өрөө
          </text>
          <text x="210" y="256" textAnchor="middle" fill="#C8A977" fontSize="10.5" fontWeight="500">
            Дээвэр хүрээлсэн террас
          </text>
        </g>
      )}
    </svg>
  );
}

export default function ResidencePlans() {
  const [selectedCategory, setSelectedCategory] = useState<AreaCategory>('all');
  const [selectedAreaId, setSelectedAreaId] = useState<string>(RESIDENCE_AREAS[0].id);

  const filteredAreas =
    selectedCategory === 'all'
      ? RESIDENCE_AREAS
      : RESIDENCE_AREAS.filter((item) => item.category === selectedCategory);

  const activeArea =
    filteredAreas.find((item) => item.id === selectedAreaId) ??
    filteredAreas[0] ??
    RESIDENCE_AREAS[0];

  return (
    <section
      id="residences"
      className="py-20 md:py-28 border-t border-white/12 bg-transparent"
    >
      <div className="max-w-[1200px] mx-auto px-6 md:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium text-[#C8A977] tracking-wide mb-2">
              Эхний байдлаарх талбайн сонголт
            </p>
            <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#F3F1EC]">
              Орон зайн төлөвлөлт
            </h2>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 luxury-glass-subtle rounded-lg self-start md:self-auto"
            role="tablist"
            aria-label="Өрөөний ангилал"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === tab.id}
                onClick={() => {
                  setSelectedCategory(tab.id);
                  const nextMatch =
                    tab.id === 'all'
                      ? RESIDENCE_AREAS[0]
                      : RESIDENCE_AREAS.find((a) => a.category === tab.id);
                  if (nextMatch) setSelectedAreaId(nextMatch.id);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === tab.id
                    ? 'bg-[#C8A977] text-[#0B0D0E] font-semibold'
                    : 'text-[#F3F1EC]/70 hover:text-[#F3F1EC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col divide-y divide-white/10 border-t border-b border-white/12 luxury-glass-subtle rounded-xl overflow-hidden">
            {filteredAreas.map((area) => {
              const isSelected = area.id === activeArea.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setSelectedAreaId(area.id)}
                  className={`w-full text-left py-5 px-5 transition-colors flex items-baseline justify-between gap-4 cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.11]'
                      : 'hover:bg-white/[0.05]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#F3F1EC]/60 mb-1">
                      <span>{area.roomLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{area.orientation}</span>
                    </div>
                    <div className="text-base font-medium text-[#F3F1EC]">
                      {area.name}
                    </div>
                  </div>
                  <div className="font-display text-3xl font-medium text-[#F3F1EC] tabular-nums whitespace-nowrap shrink-0">
                    {area.sqm} <span className="text-lg text-[#C8A977]">м²</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 luxury-glass luxury-glass-shine rounded-xl p-6 md:p-10 flex flex-col justify-between">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#C8A977] font-medium mb-1">
                  <span>{activeArea.roomLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeArea.orientation}</span>
                </div>
                <h3 className="font-display text-2xl md:text-3xl font-medium text-[#F3F1EC]">
                  {activeArea.name}
                </h3>
              </div>
              <div className="font-display text-4xl md:text-5xl font-medium text-[#F3F1EC] tabular-nums whitespace-nowrap shrink-0">
                {activeArea.sqm} <span className="text-2xl text-[#C8A977]">м²</span>
              </div>
            </div>

            <div className="py-8 flex items-center justify-center">
              <ArchitecturalFloorSilhouette variant={activeArea.layoutVariant} />
            </div>

            <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-[#F3F1EC]/70">
              <p className="max-w-lg">{activeArea.description}</p>
              <span className="text-xs text-[#F3F1EC]/45 whitespace-nowrap shrink-0">
                Урьдчилсан бүдүүвч
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
