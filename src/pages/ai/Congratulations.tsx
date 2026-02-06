import { useState } from 'react';
import { apiClient } from '../../services/api';

interface TopProfessor {
  professorId: string;
  professorName: string;
  email: string | null;
  document: string;
  averageScore: number;
  totalEvaluations: number;
  subjects: string;
  programs: string;
  categoryScores: Record<string, number>;
  hasEmail: boolean;
}

export default function Congratulations() {
  const [professors, setProfessors] = useState<TopProfessor[]>([]);
  const [minScore, setMinScore] = useState(4.0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sendResults, setSendResults] = useState<Array<{
    professorId: string;
    professorName?: string;
    status: string;
    message: string;
  }> | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>('');
  const [loadingPreview, setLoadingPreview] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    setSendResults(null);

    try {
      const result = await apiClient.getTopProfessors(minScore, limit);
      setProfessors(result.professors);
      setSelected(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al buscar profesores');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    const emailProfs = professors.filter((p) => p.hasEmail);
    if (selected.size === emailProfs.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(emailProfs.map((p) => p.professorId)));
    }
  };

  const handleSend = async () => {
    if (selected.size === 0) return;
    setSending(true);
    setError(null);

    try {
      const result = await apiClient.sendCongratulations(Array.from(selected));
      setSendResults(result.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar felicitaciones');
    } finally {
      setSending(false);
    }
  };

  const handlePreview = async (professorId: string, name: string) => {
    setLoadingPreview(true);
    setPreviewName(name);
    try {
      const result = await apiClient.previewCongratulation(professorId);
      setPreviewHtml(result.htmlPreview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar vista previa');
    } finally {
      setLoadingPreview(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />
        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Inteligencia Artificial
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            FELICITACIONES
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Envia correos de felicitacion generados por IA a los mejores profesores segun sus evaluaciones docentes.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Search Config */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
          <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Buscar mejores profesores</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Puntaje minimo:</label>
              <input
                type="number"
                min="1"
                max="5"
                step="0.1"
                value={minScore}
                onChange={(e) => setMinScore(parseFloat(e.target.value))}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
              />
            </div>
            <div>
              <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Limite:</label>
              <input
                type="number"
                min="1"
                max="50"
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value))}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSearch}
                disabled={loading}
                className="bg-[#030568] hover:bg-[#030568]/80 disabled:bg-gray-300 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm"
              >
                {loading ? 'Buscando...' : 'Buscar profesores'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-8">
            {error}
          </div>
        )}

        {/* Results */}
        {professors.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm mb-8">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xs tracking-widest uppercase text-gray-600">
                {professors.length} profesores destacados
              </h2>
              <div className="flex gap-3">
                <button
                  onClick={toggleAll}
                  className="text-xs text-[#030568] hover:text-[#030568]/80 transition-colors"
                >
                  {selected.size === professors.filter((p) => p.hasEmail).length
                    ? 'Deseleccionar todos'
                    : 'Seleccionar todos con email'}
                </button>
                <button
                  onClick={handleSend}
                  disabled={selected.size === 0 || sending}
                  className="bg-[#facc15] hover:bg-[#facc15]/80 disabled:bg-gray-300 text-[#030568] font-medium py-2 px-4 rounded-lg transition-colors text-xs"
                >
                  {sending ? 'Enviando...' : `Enviar felicitaciones (${selected.size})`}
                </button>
              </div>
            </div>

            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase w-10"></th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Profesor</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Promedio</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Evaluaciones</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Materias</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {professors.map((p) => (
                  <tr key={p.professorId} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(p.professorId)}
                        onChange={() => toggleSelect(p.professorId)}
                        disabled={!p.hasEmail}
                        className="rounded border-gray-300 text-[#030568] focus:ring-[#030568]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">{p.professorName}</div>
                      <div className="text-xs text-gray-500">{p.document}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {p.email || <span className="text-gray-400 italic">Sin email</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-bold ${
                        p.averageScore >= 4.5 ? 'text-green-600' :
                        p.averageScore >= 4.0 ? 'text-blue-600' : 'text-yellow-600'
                      }`}>
                        {p.averageScore}/5
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{p.totalEvaluations}</td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-xs truncate">{p.subjects}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handlePreview(p.professorId, p.professorName)}
                        disabled={loadingPreview}
                        className="text-xs text-[#030568] hover:text-[#030568]/80 transition-colors"
                      >
                        Vista previa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Send Results */}
        {sendResults && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Resultados del envio</h2>
            <div className="space-y-2">
              {sendResults.map((r, i) => (
                <div
                  key={i}
                  className={`flex justify-between items-center px-4 py-3 rounded-lg text-sm ${
                    r.status === 'sent'
                      ? 'bg-green-50 text-green-700'
                      : r.status === 'skipped'
                      ? 'bg-yellow-50 text-yellow-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  <span className="font-medium">{r.professorName || r.professorId}</span>
                  <span>{r.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Email Preview Modal */}
        {(previewHtml || loadingPreview) && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-3xl w-full max-h-[80vh] overflow-hidden">
              <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                <h3 className="text-sm font-medium text-gray-900">
                  Vista previa - {previewName}
                </h3>
                <button
                  onClick={() => { setPreviewHtml(null); }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[calc(80vh-60px)]">
                {loadingPreview ? (
                  <div className="text-center py-12">
                    <div className="inline-block w-8 h-8 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-sm text-gray-600">Generando email con IA...</p>
                  </div>
                ) : (
                  <div dangerouslySetInnerHTML={{ __html: previewHtml || '' }} />
                )}
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-sm text-gray-600">Buscando mejores profesores...</p>
          </div>
        )}
      </div>
    </div>
  );
}
