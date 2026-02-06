import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type { SubjectSummary } from '../../types';
import Modal from '../../components/Modal';

export default function SubjectSummaries() {
  const [subjectSummaries, setSubjectSummaries] = useState<SubjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSummary, setSelectedSummary] = useState<SubjectSummary | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    loadSubjectSummaries();
  }, [currentPage]);

  const loadSubjectSummaries = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getSubjectSummaries(currentPage, itemsPerPage);
      setSubjectSummaries(response.items);

      if (response.totalCount !== undefined) {
        setTotalItems(response.totalCount);
        setTotalPages(Math.ceil(response.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (err) {
      setError('Error al cargar los resúmenes de asignatura: ' + (err as Error).message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSummaryClick = (summary: SubjectSummary) => {
    setSelectedSummary(summary);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedSummary(null);
  };

  if (loading && subjectSummaries.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando resúmenes...</div>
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
            backgroundImage: `url('https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Análisis Académico
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            RESÚMENES DE ASIGNATURA
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Consulta los resúmenes finales generados para cada asignatura y profesor
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-800 text-red-400 rounded-lg">
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Asignatura</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Profesor</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Resumen Final</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Tokens</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {loading && subjectSummaries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                    Cargando resúmenes...
                  </td>
                </tr>
              ) : subjectSummaries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay resúmenes de asignatura disponibles
                  </td>
                </tr>
              ) : (
                subjectSummaries.map((summary) => (
                  <tr key={summary.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {summary.subject?.name || summary.subjectId.substring(0, 8)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                    </td>
                    <td
                      className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate cursor-pointer hover:text-[#030568] transition-colors"
                      title={summary.finalSummary}
                      onClick={() => handleSummaryClick(summary)}
                    >
                      {summary.finalSummary}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900/30 text-blue-400">
                        {summary.totalTokens}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(summary.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Mostrando <span className="font-medium text-gray-900">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium text-gray-900">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="font-medium text-gray-900">{totalItems}</span> resultados
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
              }`}
            >
              Anterior
            </button>

            <span className="px-4 py-2 text-gray-600">
              Página <span className="text-gray-900 font-medium">{currentPage}</span> de <span className="text-gray-900 font-medium">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
              }`}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title="Resumen Final de la Asignatura"
      >
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-600 text-xs tracking-wide uppercase mb-2">Profesor</h4>
            <p className="text-gray-900">{selectedSummary?.professor?.fullName || selectedSummary?.professorId.substring(0, 8)}</p>
          </div>
          <div>
            <h4 className="font-medium text-gray-600 text-xs tracking-wide uppercase mb-2">Asignatura</h4>
            <p className="text-gray-900">{selectedSummary?.subject?.name || selectedSummary?.subjectId.substring(0, 8)}</p>
          </div>
          <div>
            <h4 className="font-medium text-gray-600 text-xs tracking-wide uppercase mb-2">Resumen Completo</h4>
            <div className="bg-white border border-gray-200 p-4 rounded-lg mt-1 whitespace-pre-wrap text-gray-600 max-h-96 overflow-y-auto">
              {selectedSummary?.finalSummary}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-600 text-xs tracking-wide uppercase mb-2">Tokens</h4>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-900/30 text-blue-400">
                {selectedSummary?.totalTokens}
              </span>
            </div>
            <div>
              <h4 className="font-medium text-gray-600 text-xs tracking-wide uppercase mb-2">Fecha</h4>
              <p className="text-gray-900">{new Date(selectedSummary?.createdAt || '').toLocaleString()}</p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
