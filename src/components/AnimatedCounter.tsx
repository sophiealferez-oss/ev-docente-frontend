import { useState, useEffect, useRef } from 'react';

interface AnimatedCounterProps {
  value: number;
  className?: string;
}

const AnimatedCounter: React.FC<AnimatedCounterProps> = ({ value, className }) => {
  const [count, setCount] = useState(0);
  const hasAnimated = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (entry.isIntersecting) {
          // Si está visible y aún no se ha animado
          if (!hasAnimated.current) {
            hasAnimated.current = true;

            // Animación gradual del conteo
            const duration = 2000; // 2 segundos
            const startTime = performance.now();

            const animate = (currentTime: number) => {
              const elapsed = currentTime - startTime;
              const progress = Math.min(elapsed / duration, 1);

              // Función de easing para suavizar la animación
              const easeOutCubic = 1 - Math.pow(1 - progress, 3);
              const currentCount = Math.floor(easeOutCubic * value);

              setCount(currentCount);

              if (progress < 1) {
                requestAnimationFrame(animate);
              } else {
                setCount(value); // Asegurar que se llega al valor final exacto
              }
            };

            requestAnimationFrame(animate);
          }
        } else {
          // Si no está visible, resetear para permitir animación en futuro
          hasAnimated.current = false;
          setCount(0);
        }
      },
      { threshold: 0.5 } // Se activa cuando el 50% del elemento es visible
    );

    observer.observe(containerRef.current);

    return () => {
      if (observer) {
        observer.disconnect();
      }
    };
  }, [value]);

  return (
    <div ref={containerRef} className={className}>
      {count.toLocaleString()}
    </div>
  );
};

export default AnimatedCounter;