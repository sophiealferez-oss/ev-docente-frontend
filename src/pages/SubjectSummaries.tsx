import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import type { SubjectSummary } from '../types';
import Modal from '../components/Modal';

export default function SubjectSummaries() {
  const [subjectSummaries, setSubjectSummaries] = useState<SubjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSummary, setSelectedSummary] = useState<SubjectSummary | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    loadSubjectSummaries();
  }, []);

  const loadSubjectSummaries = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getSubjectSummaries(1, 100); // Carga las primeras 100
      setSubjectSummaries(response.items);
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

  if (loading) {
    return <div className="p-4">Cargando resúmenes de asignatura...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">{error}</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Resúmenes de Asignatura</h1>

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asignatura</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Resumen Final</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tokens</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {subjectSummaries.length > 0 ? (
              subjectSummaries.map((summary) => (
                <tr key={summary.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.subject?.name || summary.subjectId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                  </td>
                  <td
                    className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate cursor-pointer hover:text-blue-600 hover:underline"
                    title={summary.finalSummary}
                    onClick={() => handleSummaryClick(summary)}
                  >
                    {summary.finalSummary}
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
                <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                  No hay resúmenes de asignatura disponibles
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={`Resumen Final de la Asignatura`}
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
              {selectedSummary?.finalSummary}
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