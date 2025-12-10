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

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [cutSummariesResponse, cutsResponse] = await Promise.all([
        apiClient.getCutSummaries(1, 100), // Carga las primeras 100
        apiClient.getCuts(1, 1000) // Carga todos los cortes
      ]);

      setCutSummaries(cutSummariesResponse.items);
      setCuts(cutsResponse.items);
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