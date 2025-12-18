import { useState, useEffect } from 'react';

const ScrollButton = () => {
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Mostrar el botón después de que el usuario se desplace 300px verticalmente
      if (window.scrollY > 300) {
        setShowButton(true);
      } else {
        setShowButton(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const scrollToBottom = () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight - window.innerHeight,
      behavior: 'smooth'
    });
  };

  const handleTopClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Evitar que se active el efecto de hover
    scrollToTop();
  };

  const handleBottomClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Evitar que se active el efecto de hover
    scrollToBottom();
  };

  if (!showButton) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="relative group">
        {/* Botón principal con cursor pointer */}
        <div className="w-12 h-12 rounded-full bg-[#ff5722] text-white flex items-center justify-center shadow-lg border border-[#ff5722]/30 cursor-pointer group-hover:bg-[#ff5722]/90 transition-all duration-300">
          {/* Flecha hacia arriba */}
          <svg
            onClick={handleTopClick}
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6 absolute"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            style={{ cursor: 'pointer' }}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 15l7-7 7 7"
            />
          </svg>
        </div>

        {/* Botón de flecha hacia abajo que aparece al hacer hover */}
        <div className="absolute -top-14 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none group-hover:pointer-events-auto">
          <button
            onClick={handleBottomClick}
            className="w-10 h-10 rounded-full bg-[#ff5722]/90 hover:bg-[#ff5722] text-white flex items-center justify-center shadow-lg border border-[#ff5722]/30"
            aria-label="Ir abajo"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScrollButton;