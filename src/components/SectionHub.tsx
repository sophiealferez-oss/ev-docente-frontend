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
    <div className="min-h-screen bg-white text-gray-900">
      {/* Header de sección */}
      <section className={`pt-20 pb-10 ${accentGold ? 'bg-[#030568]' : 'bg-[#030568]'}`}>
        <div className="max-w-5xl mx-auto px-4 md:px-6 text-center">
          <p className="text-[#facc15] text-xs tracking-[0.3em] uppercase mb-2">{subtitle}</p>
          <h1 className="font-display text-4xl md:text-5xl tracking-wide text-white">
            {accentGold ? <span className="text-[#facc15]">{title}</span> : title}
          </h1>
        </div>
      </section>

      {/* Grid de tarjetas */}
      <section className="py-10 md:py-16">
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <div className={`grid grid-cols-2 ${items.length <= 3 ? 'md:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4'} gap-4 md:gap-5`}>
            {items.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`group p-5 md:p-6 bg-white border border-gray-200 rounded-lg transition-all duration-200 hover:shadow-md ${
                  accentGold
                    ? 'hover:border-[#facc15] hover:shadow-[#facc15]/10'
                    : 'hover:border-[#030568]/40'
                }`}
              >
                <div className={`mb-3 ${accentGold ? 'text-[#facc15]' : 'text-[#030568]'}`}>
                  {item.icon}
                </div>
                <h3 className="text-sm font-medium text-gray-900 group-hover:text-[#030568] transition-colors">
                  {item.name}
                </h3>
                <p className="text-xs text-gray-500 mt-1 tracking-wide">{item.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
