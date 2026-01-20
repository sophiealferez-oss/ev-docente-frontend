import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      {/* Background gradient effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#ff5722]/5 via-transparent to-transparent" />

      <div className="relative z-10 max-w-2xl w-full">
        {/* Main card */}
        <div className="bg-[#111111] border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="p-12 text-center">
            {/* Badge */}
            <p className="text-[10px] md:text-xs tracking-widest text-[#ff5722] uppercase mb-4">
              Error de Navegación
            </p>

            {/* 404 Number with gradient */}
            <div className="text-8xl md:text-9xl font-bold bg-gradient-to-r from-[#ff5722] to-[#ff8a65] bg-clip-text text-transparent mb-6">
              404
            </div>

            {/* Title */}
            <h1 className="font-display text-2xl md:text-3xl tracking-wide text-white mb-4">
              PÁGINA NO ENCONTRADA
            </h1>

            {/* Description */}
            <p className="text-gray-400 text-sm md:text-base mb-8 max-w-md mx-auto">
              Lo sentimos, la página que estás buscando no existe o ha sido movida.
            </p>

            {/* Button */}
            <div className="flex justify-center">
              <Link
                to="/"
                className="bg-[#ff5722] hover:bg-[#ff5722]/80 text-white font-medium py-3 px-8 rounded-lg transition-colors inline-flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Volver al Inicio
              </Link>
            </div>
          </div>

          {/* Bottom accent line */}
          <div className="h-1 bg-gradient-to-r from-transparent via-[#ff5722] to-transparent" />
        </div>

        {/* Additional decorative elements */}
        <div className="mt-8 text-center">
          <p className="text-xs tracking-wide text-gray-600 uppercase">
            Sistema de Gestión Académica
          </p>
        </div>
      </div>
    </div>
  );
}
