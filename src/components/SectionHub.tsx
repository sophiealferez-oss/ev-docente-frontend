import { Link } from 'react-router-dom';

export interface SectionItem {
  name: string;
  path: string;
  description: string;
  icon: React.ReactNode;
}

interface SectionHubProps {
  title: string;
  subtitle: string;
  items: SectionItem[];
  accentGold?: boolean;
}

export default function SectionHub({ title, subtitle, items, accentGold }: SectionHubProps) {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      {/* Header de sección */}
      <section className="pt-20 pb-12 bg-[#030568]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 text-center">
          <p className="text-[#facc15] text-xs tracking-[0.3em] uppercase mb-3">{subtitle}</p>
          <h1 className="font-display text-4xl md:text-5xl tracking-wide text-white">
            {accentGold ? <span className="text-[#facc15]">{title}</span> : title}
          </h1>
        </div>
      </section>

      {/* Grid de botones interactivos */}
      <section className="py-10 md:py-14 flex-grow">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${items.length <= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4'} gap-5 md:gap-6`}>
            {items.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`group relative flex items-center gap-4 p-5 md:p-6 bg-white rounded-xl border-2 border-transparent shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                  accentGold
                    ? 'hover:border-[#facc15] hover:shadow-[#facc15]/15'
                    : 'hover:border-[#030568] hover:shadow-[#030568]/10'
                }`}
              >
                {/* Icono */}
                <div className={`flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center transition-colors duration-300 ${
                  accentGold
                    ? 'bg-[#facc15]/10 text-[#facc15] group-hover:bg-[#facc15]/20'
                    : 'bg-[#030568]/10 text-[#030568] group-hover:bg-[#030568]/20'
                }`}>
                  {item.icon}
                </div>

                {/* Texto */}
                <div className="flex-grow min-w-0">
                  <h3 className={`text-sm font-semibold text-gray-900 transition-colors duration-300 ${
                    accentGold ? 'group-hover:text-[#b8960f]' : 'group-hover:text-[#030568]'
                  }`}>
                    {item.name}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 tracking-wide">{item.description}</p>
                </div>

                {/* Flecha */}
                <div className={`flex-shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-0 group-hover:translate-x-1 ${
                  accentGold ? 'text-[#facc15]' : 'text-[#030568]'
                }`}>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 bg-gray-100 border-t border-gray-200 mt-auto">
        <div className="max-w-6xl mx-auto px-4 md:px-6 text-center">
          <p className="text-[10px] md:text-xs tracking-widest text-gray-400 uppercase">
            Sistema de evaluación docente con IA — Universitaria de Colombia
          </p>
        </div>
      </footer>
    </div>
  );
}
