import { useState, useEffect } from 'react';

interface Step {
  step: string;
  title: string;
  desc: string;
}

interface CarouselStepsProps {
  steps: Step[];
}

const CarouselSteps: React.FC<CarouselStepsProps> = ({ steps }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Cambiar automáticamente cada 5 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % steps.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [steps.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  return (
    <div className="relative max-w-4xl mx-auto">
      <div className="relative h-96 overflow-hidden rounded-xl">
        {steps.map((step, index) => (
          <div
            key={index}
            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-1000 ${
              index === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
            style={{ display: index === currentIndex ? 'flex' : 'none' }}
          >
            <div className="text-center p-8 max-w-2xl">
              <div className="text-[#030568] text-3xl font-bold mb-4">Paso {step.step}</div>
              <h3 className="font-display text-2xl md:text-3xl text-gray-900 mb-4">{step.title}</h3>
              <p className="text-gray-600 text-base md:text-lg">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Indicadores */}
      <div className="flex justify-center mt-6 space-x-2">
        {steps.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`w-3 h-3 rounded-full transition-colors ${
              index === currentIndex ? 'bg-[#030568]' : 'bg-gray-600'
            }`}
            aria-label={`Ir al paso ${index + 1}`}
          />
        ))}
      </div>

      {/* Controles de navegación */}
      <button
        onClick={() => setCurrentIndex((prev) => (prev - 1 + steps.length) % steps.length)}
        className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/40 text-gray-900 p-2 rounded-full z-20 transition-colors"
        aria-label="Anterior"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onClick={() => setCurrentIndex((prev) => (prev + 1) % steps.length)}
        className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/40 text-gray-900 p-2 rounded-full z-20 transition-colors"
        aria-label="Siguiente"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
};

export default CarouselSteps;