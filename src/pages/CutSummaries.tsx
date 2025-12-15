import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import type { CutSummary, Cut } from '../types';
import Modal from '../components/Modal';

export default function CutSummaries() {
  const [cutSummaries, setCutSummaries] = useState<CutSummary[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSummary, setSelectedSummary] = useState<CutSummary | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // Mostrar 10 por página
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    loadAllData();
  }, [currentPage]);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [cutSummariesResponse, cutsResponse] = await Promise.all([
        apiClient.getCutSummaries(currentPage, itemsPerPage), // Usar paginación
        apiClient.getCuts(1, 1000) // Carga todos los cortes
      ]);

      setCutSummaries(cutSummariesResponse.items);
      setCuts(cutsResponse.items);

      // Actualizar la información de paginación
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

  if (loading) {
    return <div className="p-4">Cargando resúmenes de corte...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">{error}</div>;
  }

  // Function to get cut number by cutId
  const getCutNumber = (cutId: string): number | string => {
    const cut = cuts.find(c => c.id === cutId);
    return cut?.cutNumber || cutId.substring(0, 8);
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Resúmenes de Corte</h1>

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Corte</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asignatura</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Resumen</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tokens</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {cutSummaries.length > 0 ? (
              cutSummaries.map((summary) => (
                <tr key={summary.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {getCutNumber(summary.cutId)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.subject?.name || summary.subjectId.substring(0, 8)}
                  </td>
                  <td
                    className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate cursor-pointer hover:text-blue-600 hover:underline"
                    title={summary.summary}
                    onClick={() => handleSummaryClick(summary)}
                  >
                    {summary.summary}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.totalTokens}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(summary.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                  No hay resúmenes de corte disponibles
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      <div className="mt-6 flex items-center justify-between">
        <div className="text-sm text-gray-700">
          Mostrando <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
          <span className="font-medium">{totalItems}</span> resultados
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`px-4 py-2 rounded-md ${currentPage === 1 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
          >
            Anterior
          </button>

          <span className="px-4 py-2 text-gray-700">
            Página {currentPage} de {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
            className={`px-4 py-2 rounded-md ${currentPage === totalPages || totalPages === 0 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
          >
            Siguiente
          </button>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={`Resumen del Corte ${getCutNumber(selectedSummary?.cutId || '')}`}
      >
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-700">Profesor</h4>
            <p className="text-gray-900">{selectedSummary?.professor?.fullName || selectedSummary?.professorId.substring(0, 8)}</p>
          </div>
          <div>
            <h4 className="font-medium text-gray-700">Asignatura</h4>
            <p className="text-gray-900">{selectedSummary?.subject?.name || selectedSummary?.subjectId.substring(0, 8)}</p>
          </div>
          <div>
            <h4 className="font-medium text-gray-700">Resumen Completo</h4>
            <div className="bg-gray-50 p-4 rounded border mt-1 whitespace-pre-wrap text-gray-900">
              {selectedSummary?.summary}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-700">Tokens</h4>
              <p className="text-gray-900">{selectedSummary?.totalTokens}</p>
            </div>
            <div>
              <h4 className="font-medium text-gray-700">Fecha</h4>
              <p className="text-gray-900">{new Date(selectedSummary?.createdAt || '').toLocaleString()}</p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}