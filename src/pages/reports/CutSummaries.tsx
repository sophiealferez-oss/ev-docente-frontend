import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type { CutSummary, Cut } from '../../types';
import Modal from '../../components/Modal';

export default function CutSummaries() {
  const [cutSummaries, setCutSummaries] = useState<CutSummary[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSummary, setSelectedSummary] = useState<CutSummary | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    loadAllData();
  }, [currentPage]);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [cutSummariesResponse, cutsResponse] = await Promise.all([
        apiClient.getCutSummaries(currentPage, itemsPerPage),
        apiClient.getCuts(1, 1000)
      ]);

      setCutSummaries(cutSummariesResponse.items);
      setCuts(cutsResponse.items);

      if (cutSummariesResponse.totalCount !== undefined) {
        setTotalItems(cutSummariesResponse.totalCount);
        setTotalPages(Math.ceil(cutSummariesResponse.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (err) {
      setError('Error al cargar los datos: ' + (err as Error).message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSummaryClick = (summary: CutSummary) => {
    setSelectedSummary(summary);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedSummary(null);
  };

  const getCutNumber = (cutId: string): number | string => {
    const cut = cuts.find(c => c.id === cutId);
    return cut?.cutNumber || cutId.substring(0, 8);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4 flex items-center justify-center">
        <div className="text-gray-600">Cargando resúmenes de corte...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-red-900/20 border border-red-800 text-red-400 px-6 py-4 rounded-lg">
            <h3 className="font-semibold mb-2">Error</h3>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Reportes con IA
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            RESÚMENES DE CORTE
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Ver resúmenes de cortes generados con IA
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Corte
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Profesor
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Asignatura
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Resumen
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Tokens
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Fecha
                </th>
              </tr>
            </thead>
            <tbody>
              {cutSummaries.length > 0 ? (
                cutSummaries.map((summary) => (
                  <tr key={summary.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#030568]/20 text-[#030568] border border-[#030568]/30">
                        Corte {getCutNumber(summary.cutId)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {summary.subject?.name || summary.subjectId.substring(0, 8)}
                    </td>
                    <td
                      className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate cursor-pointer hover:text-[#030568] transition-colors"
                      title={summary.summary}
                      onClick={() => handleSummaryClick(summary)}
                    >
                      <div className="flex items-center gap-2">
                        <span className="truncate">{summary.summary}</span>
                        <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
                        {summary.totalTokens}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(summary.createdAt).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay resúmenes de corte disponibles
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Mostrando <span className="text-gray-900 font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> a{' '}
            <span className="text-gray-900 font-medium">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="text-gray-900 font-medium">{totalItems}</span> resultados
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              ← Anterior
            </button>

            <span className="px-4 py-2 text-sm text-gray-600">
              Página <span className="text-gray-900">{currentPage}</span> de <span className="text-gray-900">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              Siguiente →
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={`Resumen del Corte ${getCutNumber(selectedSummary?.cutId || '')}`}
      >
        <div className="space-y-6">
          <div>
            <h4 className="text-xs tracking-widest uppercase text-gray-600 mb-2">Profesor</h4>
            <p className="text-gray-900 text-sm">
              {selectedSummary?.professor?.fullName || selectedSummary?.professorId.substring(0, 8)}
            </p>
          </div>
          <div>
            <h4 className="text-xs tracking-widest uppercase text-gray-600 mb-2">Asignatura</h4>
            <p className="text-gray-900 text-sm">
              {selectedSummary?.subject?.name || selectedSummary?.subjectId.substring(0, 8)}
            </p>
          </div>
          <div>
            <h4 className="text-xs tracking-widest uppercase text-gray-600 mb-2">Resumen Completo</h4>
            <div className="bg-white border border-gray-200 p-4 rounded-lg mt-2 whitespace-pre-wrap text-gray-600 text-sm max-h-96 overflow-y-auto">
              {selectedSummary?.summary}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
            <div>
              <h4 className="text-xs tracking-widest uppercase text-gray-600 mb-2">Tokens</h4>
              <p className="text-gray-900 text-sm">
                <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  {selectedSummary?.totalTokens}
                </span>
              </p>
            </div>
            <div>
              <h4 className="text-xs tracking-widest uppercase text-gray-600 mb-2">Fecha</h4>
              <p className="text-gray-900 text-sm">
                {new Date(selectedSummary?.createdAt || '').toLocaleString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
