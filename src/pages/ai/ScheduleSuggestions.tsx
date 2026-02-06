import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type { Shift, Cut } from '../../types';

interface AiSuggestion {
  subjectName: string;
  subjectOrder: number;
  suggestedDate: string;
  suggestedStartTime: string;
  suggestedEndTime: string;
  evaluationMinutesBefore: number;
  reasoning: string;
}

interface AiResponse {
  suggestions: AiSuggestion[];
  generalRecommendations: string;
}

interface ScheduleStatus {
  shiftName: string;
  schedules: {
    active: number;
    closed: number;
    total: number;
    details: Array<{
      id: string;
      scheduledDate: string;
      subjectOrder: number;
      classStartTime: string;
      classEndTime: string;
      evaluationMinutesBefore: number;
    }>;
  };
  evaluationSessions: {
    scheduled: number;
    inProgress: number;
    completed: number;
    canceled: number;
    total: number;
  };
  completionRate: number;
}

export default function ScheduleSuggestions() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [selectedShift, setSelectedShift] = useState('');
  const [selectedCut, setSelectedCut] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<AiResponse | null>(null);
  const [rawResponse, setRawResponse] = useState<string | null>(null);
  const [scheduleStatus, setScheduleStatus] = useState<ScheduleStatus | null>(null);
  const [contextInfo, setContextInfo] = useState<{
    shiftName: string;
    cutNumber: number;
    totalStudents: number;
    subjects: string[];
  } | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [shiftsRes, cutsRes] = await Promise.all([
          apiClient.getShifts(),
          apiClient.getCuts(),
        ]);
        setShifts(shiftsRes.items || []);
        setCuts(cutsRes.items || []);
      } catch {
        setError('Error al cargar datos iniciales');
      }
    };
    loadData();
  }, []);

  const handleGetSuggestion = async () => {
    if (!selectedShift || !selectedCut) return;
    setLoading(true);
    setError(null);
    setSuggestion(null);
    setRawResponse(null);

    try {
      const result = await apiClient.getScheduleSuggestion(selectedShift, selectedCut);
      setContextInfo({
        shiftName: result.shiftName,
        cutNumber: result.cutNumber,
        totalStudents: result.totalStudents,
        subjects: result.subjects,
      });
      setRawResponse(result.aiSuggestion);

      try {
        const parsed = JSON.parse(result.aiSuggestion) as AiResponse;
        setSuggestion(parsed);
      } catch {
        setSuggestion(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener sugerencia');
    } finally {
      setLoading(false);
    }
  };

  const handleGetStatus = async () => {
    if (!selectedShift) return;
    setLoadingStatus(true);

    try {
      const result = await apiClient.getScheduleStatus(selectedShift);
      setScheduleStatus(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener estado');
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleApplySuggestion = async (s: AiSuggestion) => {
    if (!selectedShift || !selectedCut) return;
    try {
      await apiClient.createShiftSchedule({
        shiftId: selectedShift,
        cutId: selectedCut,
        subjectOrder: s.subjectOrder,
        scheduledDate: s.suggestedDate,
        classStartTime: s.suggestedStartTime + ':00',
        classEndTime: s.suggestedEndTime + ':00',
        evaluationSendMinutesBefore: s.evaluationMinutesBefore,
      });
      alert(`Horario aplicado: ${s.subjectName} - ${s.suggestedDate}`);
      if (selectedShift) handleGetStatus();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al aplicar sugerencia');
    }
  };

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero */}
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
            Inteligencia Artificial
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            SUGERENCIAS DE HORARIO
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            La IA analiza patrones y datos historicos para sugerir las fechas y horarios optimos de evaluacion docente.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Selector */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
          <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Configuracion</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Jornada:</label>
              <select
                value={selectedShift}
                onChange={(e) => {
                  setSelectedShift(e.target.value);
                  setScheduleStatus(null);
                }}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
              >
                <option value="">Seleccione una jornada</option>
                {shifts
                  .filter((s) => !s.isDeleted)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Corte:</label>
              <select
                value={selectedCut}
                onChange={(e) => setSelectedCut(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
              >
                <option value="">Seleccione un corte</option>
                {cuts
                  .filter((c) => !c.isDeleted)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      Corte {c.cutNumber} - {c.status}
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                onClick={handleGetSuggestion}
                disabled={!selectedShift || !selectedCut || loading}
                className="bg-[#030568] hover:bg-[#030568]/80 disabled:bg-gray-300 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm"
              >
                {loading ? 'Analizando...' : 'Obtener sugerencias IA'}
              </button>
              <button
                onClick={handleGetStatus}
                disabled={!selectedShift || loadingStatus}
                className="bg-gray-600 hover:bg-gray-500 disabled:bg-gray-300 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm"
              >
                {loadingStatus ? 'Cargando...' : 'Ver estado'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-8">
            {error}
          </div>
        )}

        {/* Status Panel */}
        {scheduleStatus && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">
              Estado de programacion - {scheduleStatus.shiftName}
            </h2>
            <div className="grid gap-4 md:grid-cols-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-blue-700">{scheduleStatus.schedules.active}</div>
                <div className="text-xs text-blue-600 uppercase">Horarios activos</div>
              </div>
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-green-700">{scheduleStatus.evaluationSessions.completed}</div>
                <div className="text-xs text-green-600 uppercase">Completadas</div>
              </div>
              <div className="bg-yellow-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-yellow-700">{scheduleStatus.evaluationSessions.scheduled}</div>
                <div className="text-xs text-yellow-600 uppercase">Programadas</div>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-purple-700">{scheduleStatus.completionRate}%</div>
                <div className="text-xs text-purple-600 uppercase">Tasa completado</div>
              </div>
            </div>

            {scheduleStatus.schedules.details.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Fecha</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Orden</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Hora inicio</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Hora fin</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Min. antes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleStatus.schedules.details.map((d) => (
                      <tr key={d.id} className="border-b border-gray-100">
                        <td className="px-4 py-3 text-sm text-gray-900">{d.scheduledDate}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{d.subjectOrder}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{d.classStartTime}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{d.classEndTime}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{d.evaluationMinutesBefore}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Context Info */}
        {contextInfo && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
            <h3 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Contexto del analisis</h3>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <span className="text-xs text-gray-500 uppercase">Jornada</span>
                <p className="text-sm font-medium text-gray-900">{contextInfo.shiftName}</p>
              </div>
              <div>
                <span className="text-xs text-gray-500 uppercase">Corte</span>
                <p className="text-sm font-medium text-gray-900">#{contextInfo.cutNumber}</p>
              </div>
              <div>
                <span className="text-xs text-gray-500 uppercase">Estudiantes</span>
                <p className="text-sm font-medium text-gray-900">{contextInfo.totalStudents}</p>
              </div>
              <div>
                <span className="text-xs text-gray-500 uppercase">Materias</span>
                <p className="text-sm font-medium text-gray-900">{contextInfo.subjects.join(', ') || 'N/A'}</p>
              </div>
            </div>
          </div>
        )}

        {/* AI Suggestions */}
        {suggestion && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">
                Sugerencias de la IA
              </h2>

              {suggestion.suggestions.map((s, i) => (
                <div key={i} className="border border-gray-100 rounded-lg p-5 mb-4 hover:border-[#030568]/30 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{s.subjectName}</h3>
                      <span className="text-xs text-gray-500">Orden: {s.subjectOrder}</span>
                    </div>
                    <button
                      onClick={() => handleApplySuggestion(s)}
                      className="bg-[#030568] hover:bg-[#030568]/80 text-white text-xs font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                      Aplicar horario
                    </button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-4 mb-3">
                    <div className="bg-blue-50 rounded px-3 py-2">
                      <span className="text-xs text-blue-600 uppercase block">Fecha</span>
                      <span className="text-sm font-medium text-blue-800">{s.suggestedDate}</span>
                    </div>
                    <div className="bg-green-50 rounded px-3 py-2">
                      <span className="text-xs text-green-600 uppercase block">Inicio clase</span>
                      <span className="text-sm font-medium text-green-800">{s.suggestedStartTime}</span>
                    </div>
                    <div className="bg-green-50 rounded px-3 py-2">
                      <span className="text-xs text-green-600 uppercase block">Fin clase</span>
                      <span className="text-sm font-medium text-green-800">{s.suggestedEndTime}</span>
                    </div>
                    <div className="bg-yellow-50 rounded px-3 py-2">
                      <span className="text-xs text-yellow-600 uppercase block">Min. antes</span>
                      <span className="text-sm font-medium text-yellow-800">{s.evaluationMinutesBefore}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 italic">{s.reasoning}</p>
                </div>
              ))}
            </div>

            {suggestion.generalRecommendations && (
              <div className="bg-[#030568]/5 border border-[#030568]/20 rounded-lg p-6">
                <h3 className="text-xs tracking-widest uppercase text-[#030568] mb-3">
                  Recomendaciones generales
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed">{suggestion.generalRecommendations}</p>
              </div>
            )}
          </div>
        )}

        {/* Raw Response Fallback */}
        {rawResponse && !suggestion && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Respuesta de la IA</h2>
            <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4 overflow-x-auto">
              {rawResponse}
            </pre>
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-sm text-gray-600">La IA esta analizando datos y generando sugerencias...</p>
          </div>
        )}
      </div>
    </div>
  );
}
