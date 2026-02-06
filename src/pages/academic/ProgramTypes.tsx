import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type { ProgramType, CreateProgramTypeRequest } from '../../types';

export default function ProgramTypes() {
  const [programTypes, setProgramTypes] = useState<ProgramType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateProgramTypeRequest>({
    code: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getProgramTypes();
      setProgramTypes(response.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createProgramType(formData);
      resetForm();
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al crear tipo de programa');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este tipo de programa?')) return;
    try {
      await apiClient.deleteProgramType(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar tipo de programa');
    }
  };

  const resetForm = () => {
    setFormData({ code: '' });
    setShowForm(false);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-red-900/20 border border-red-800 text-red-400 px-6 py-4 rounded-lg">
            <h3 className="font-semibold mb-2">Error al cargar datos</h3>
            <p className="text-sm">{error}</p>
            <button
              onClick={loadData}
              className="mt-4 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2 px-6 rounded-lg transition-colors"
            >
              Reintentar
            </button>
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
            backgroundImage: `url('https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRug1YP1jVX-LsxVhJB7wrpWQWXM4pYl9xMTA&s')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Módulo Académico
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            GESTIÓN DE TIPOS DE PROGRAMA
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Administra los tipos de programas académicos del sistema
          </p>

          <button
            onClick={() => setShowForm(!showForm)}
            className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <span>{showForm ? '×' : '+'}</span> {showForm ? 'Cancelar' : 'Nuevo Tipo'}
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {loading && (
          <div className="mb-4 text-sm text-gray-500">Cargando tipos de programa...</div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              Crear Nuevo Tipo de Programa
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">
                  Código del Tipo:
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  required
                  placeholder="Ej: TÉCNICOS LABORALES, PREGRADOS, POSTGRADOS"
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
              <button
                type="submit"
                className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
              >
                Crear Tipo de Programa
              </button>
            </form>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Nombre
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={2} className="px-6 py-8 text-center text-sm text-gray-500">
                    Cargando tipos de programa...
                  </td>
                </tr>
              ) : programTypes.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay tipos de programa registrados
                  </td>
                </tr>
              ) : (
                programTypes
                  .filter((pt) => !pt.isDeleted)
                  .map((pt) => (
                    <tr key={pt.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">{pt.code}</td>
                      <td className="px-6 py-4 text-sm">
                        <button
                          onClick={() => handleDelete(pt.id)}
                          className="text-red-500 hover:text-red-400 transition-colors inline-flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
