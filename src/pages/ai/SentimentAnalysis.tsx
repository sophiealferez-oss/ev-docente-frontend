import { useState } from 'react';
import { apiClient } from '../../services/api';

interface Alert {
  professorId: string;
  professorName: string;
  email: string | null;
  averageScore: number;
  totalEvaluations: number;
  subjects: string;
  alertLevel: string;
  message: string;
}

interface TrendPoint {
  date: string;
  averageScore: number;
  questionsAnswered: number;
  subject: string;
}

interface TrendsData {
  professorId: string;
  professorName: string;
  trend: string;
  dataPoints: number;
  overallAverage: number;
  highestScore: number;
  lowestScore: number;
  trendData: TrendPoint[];
}

interface SentimentResult {
  professorId: string;
  professorName: string;
  totalTextResponses: number;
  analyzedResponses: number;
  averageScore: number;
  subject: string;
  parsed: {
    overallSentiment?: string;
    sentimentScore?: number;
    positiveCount?: number;
    neutralCount?: number;
    negativeCount?: number;
    keyThemes?: string[];
    strengths?: string[];
    concerns?: string[];
    alerts?: Array<{ level: string; message: string }>;
    summary?: string;
  } | null;
  raw: string;
}

export default function SentimentAnalysis() {
  // Alerts state
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [alertStats, setAlertStats] = useState<{ total: number; high: number; medium: number } | null>(null);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [threshold, setThreshold] = useState(2.5);
  const [minEvals, setMinEvals] = useState(3);

  // Sentiment state
  const [sentimentResult, setSentimentResult] = useState<SentimentResult | null>(null);
  const [loadingSentiment, setLoadingSentiment] = useState(false);
  const [selectedProfessorId, setSelectedProfessorId] = useState('');

  // Trends state
  const [trends, setTrends] = useState<TrendsData | null>(null);
  const [loadingTrends, setLoadingTrends] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Tab state
  const [activeTab, setActiveTab] = useState<'alerts' | 'sentiment' | 'trends'>('alerts');

  const handleLoadAlerts = async () => {
    setLoadingAlerts(true);
    setError(null);
    try {
      const result = await apiClient.getSentimentAlerts(threshold, minEvals);
      setAlerts(result.alerts);
      setAlertStats({ total: result.totalAlerts, high: result.highAlerts, medium: result.mediumAlerts });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar alertas');
    } finally {
      setLoadingAlerts(false);
    }
  };

  const handleAnalyzeSentiment = async (professorId: string) => {
    if (!professorId) return;
    setLoadingSentiment(true);
    setError(null);
    setSentimentResult(null);
    try {
      const result = await apiClient.analyzeProfessorSentiment(professorId);
      let parsed = null;
      try {
        parsed = JSON.parse(result.sentimentAnalysis);
      } catch {
        // raw text fallback
      }
      setSentimentResult({
        ...result,
        parsed,
        raw: result.sentimentAnalysis,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al analizar sentimiento');
    } finally {
      setLoadingSentiment(false);
    }
  };

  const handleLoadTrends = async (professorId: string) => {
    if (!professorId) return;
    setLoadingTrends(true);
    setError(null);
    setTrends(null);
    try {
      const result = await apiClient.getProfessorTrends(professorId);
      setTrends(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar tendencias');
    } finally {
      setLoadingTrends(false);
    }
  };

  const handleProfessorAction = (professorId: string, action: 'sentiment' | 'trends') => {
    setSelectedProfessorId(professorId);
    if (action === 'sentiment') {
      setActiveTab('sentiment');
      handleAnalyzeSentiment(professorId);
    } else {
      setActiveTab('trends');
      handleLoadTrends(professorId);
    }
  };

  const getAlertColor = (level: string) => {
    switch (level) {
      case 'HIGH': return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', badge: 'bg-red-100 text-red-800' };
      case 'MEDIUM': return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', badge: 'bg-yellow-100 text-yellow-800' };
      default: return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-800' };
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'IMPROVING': return 'text-green-600';
      case 'DECLINING': return 'text-red-600';
      default: return 'text-blue-600';
    }
  };

  const getTrendLabel = (trend: string) => {
    switch (trend) {
      case 'IMPROVING': return 'En mejora';
      case 'DECLINING': return 'En declive';
      default: return 'Estable';
    }
  };

  const getSentimentColor = (sentiment?: string) => {
    if (!sentiment) return 'text-gray-600';
    const s = sentiment.toLowerCase();
    if (s.includes('positiv')) return 'text-green-600';
    if (s.includes('negativ')) return 'text-red-600';
    if (s.includes('mix') || s.includes('neutr')) return 'text-yellow-600';
    return 'text-blue-600';
  };

  const getScoreBarWidth = (score: number) => `${Math.max(0, Math.min(100, (score + 1) * 50))}%`;

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />
        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Inteligencia Artificial
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            ANÁLISIS DE SENTIMIENTO
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Analiza las opiniones de los estudiantes usando IA, detecta alertas tempranas y visualiza tendencias de desempeño docente.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-8">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-6 py-3 text-xs tracking-widest uppercase font-medium transition-colors border-b-2 ${
              activeTab === 'alerts'
                ? 'border-[#030568] text-[#030568]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Alertas
          </button>
          <button
            onClick={() => setActiveTab('sentiment')}
            className={`px-6 py-3 text-xs tracking-widest uppercase font-medium transition-colors border-b-2 ${
              activeTab === 'sentiment'
                ? 'border-[#030568] text-[#030568]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Análisis de sentimiento
          </button>
          <button
            onClick={() => setActiveTab('trends')}
            className={`px-6 py-3 text-xs tracking-widest uppercase font-medium transition-colors border-b-2 ${
              activeTab === 'trends'
                ? 'border-[#030568] text-[#030568]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Tendencias
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-8">
            {error}
          </div>
        )}

        {/* === ALERTS TAB === */}
        {activeTab === 'alerts' && (
          <div>
            {/* Config */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
              <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Configurar alertas</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Puntaje umbral:</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    value={threshold}
                    onChange={(e) => setThreshold(parseFloat(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Min. evaluaciones:</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={minEvals}
                    onChange={(e) => setMinEvals(parseInt(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleLoadAlerts}
                    disabled={loadingAlerts}
                    className="bg-[#030568] hover:bg-[#030568]/80 disabled:bg-gray-300 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm"
                  >
                    {loadingAlerts ? 'Cargando...' : 'Buscar alertas'}
                  </button>
                </div>
              </div>
            </div>

            {/* Alert Stats */}
            {alertStats && (
              <div className="grid gap-4 md:grid-cols-3 mb-8">
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
                  <div className="text-3xl font-bold text-gray-900">{alertStats.total}</div>
                  <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Total alertas</div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 shadow-sm text-center">
                  <div className="text-3xl font-bold text-red-600">{alertStats.high}</div>
                  <div className="text-xs tracking-widest uppercase text-red-500 mt-1">Alertas criticas</div>
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 shadow-sm text-center">
                  <div className="text-3xl font-bold text-yellow-600">{alertStats.medium}</div>
                  <div className="text-xs tracking-widest uppercase text-yellow-500 mt-1">Alertas medias</div>
                </div>
              </div>
            )}

            {/* Alerts list */}
            {alerts.length > 0 && (
              <div className="space-y-4">
                {alerts.map((alert) => {
                  const colors = getAlertColor(alert.alertLevel);
                  return (
                    <div key={alert.professorId} className={`${colors.bg} border ${colors.border} rounded-lg p-6`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors.badge}`}>
                              {alert.alertLevel}
                            </span>
                            <h3 className="text-sm font-semibold text-gray-900">{alert.professorName}</h3>
                          </div>
                          <p className={`text-sm ${colors.text} mb-2`}>{alert.message}</p>
                          <div className="flex flex-wrap gap-4 text-xs text-gray-600">
                            <span>Promedio: <strong>{alert.averageScore}/5</strong></span>
                            <span>Evaluaciones: <strong>{alert.totalEvaluations}</strong></span>
                            <span>Materias: {alert.subjects}</span>
                            {alert.email && <span>Email: {alert.email}</span>}
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => handleProfessorAction(alert.professorId, 'sentiment')}
                            className="text-xs bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 py-1.5 px-3 rounded-lg transition-colors"
                          >
                            Analizar
                          </button>
                          <button
                            onClick={() => handleProfessorAction(alert.professorId, 'trends')}
                            className="text-xs bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 py-1.5 px-3 rounded-lg transition-colors"
                          >
                            Tendencias
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {alertStats && alerts.length === 0 && !loadingAlerts && (
              <div className="text-center py-12 text-gray-500 text-sm">
                No hay alertas con los criterios actuales.
              </div>
            )}

            {loadingAlerts && (
              <div className="text-center py-12">
                <div className="inline-block w-8 h-8 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-sm text-gray-600">Analizando alertas...</p>
              </div>
            )}
          </div>
        )}

        {/* === SENTIMENT TAB === */}
        {activeTab === 'sentiment' && (
          <div>
            {/* Search */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
              <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Analizar profesor</h2>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">ID del profesor:</label>
                  <input
                    type="text"
                    value={selectedProfessorId}
                    onChange={(e) => setSelectedProfessorId(e.target.value)}
                    placeholder="Ingrese el GUID del profesor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => handleAnalyzeSentiment(selectedProfessorId)}
                    disabled={loadingSentiment || !selectedProfessorId}
                    className="bg-[#030568] hover:bg-[#030568]/80 disabled:bg-gray-300 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm whitespace-nowrap"
                  >
                    {loadingSentiment ? 'Analizando...' : 'Analizar sentimiento'}
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Tambien puede analizar directamente desde la pestaña de alertas.
              </p>
            </div>

            {loadingSentiment && (
              <div className="text-center py-12">
                <div className="inline-block w-8 h-8 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-sm text-gray-600">La IA esta analizando las respuestas de los estudiantes...</p>
              </div>
            )}

            {sentimentResult && (
              <div className="space-y-6">
                {/* Professor Info */}
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{sentimentResult.professorName}</h3>
                      <p className="text-xs text-gray-500 mt-1">Materia: {sentimentResult.subject}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-[#030568]">{sentimentResult.averageScore}/5</div>
                      <p className="text-xs text-gray-500">Promedio</p>
                    </div>
                  </div>
                  <div className="flex gap-6 mt-4 text-xs text-gray-600">
                    <span>Respuestas textuales: <strong>{sentimentResult.totalTextResponses}</strong></span>
                    <span>Analizadas: <strong>{sentimentResult.analyzedResponses}</strong></span>
                  </div>
                </div>

                {sentimentResult.parsed ? (
                  <>
                    {/* Overall Sentiment */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                      <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Sentimiento general</h2>
                      <div className="flex items-center gap-6">
                        <div className={`text-2xl font-bold ${getSentimentColor(sentimentResult.parsed.overallSentiment)}`}>
                          {sentimentResult.parsed.overallSentiment || 'N/A'}
                        </div>
                        {sentimentResult.parsed.sentimentScore !== undefined && (
                          <div className="flex-1">
                            <div className="flex justify-between text-xs text-gray-500 mb-1">
                              <span>Negativo (-1)</span>
                              <span>Positivo (+1)</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3 relative">
                              <div
                                className="bg-gradient-to-r from-red-400 via-yellow-400 to-green-400 h-3 rounded-full"
                                style={{ width: '100%' }}
                              />
                              <div
                                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-[#030568] rounded-full border-2 border-white shadow"
                                style={{ left: getScoreBarWidth(sentimentResult.parsed.sentimentScore) }}
                              />
                            </div>
                            <div className="text-center text-sm font-medium text-gray-700 mt-1">
                              {sentimentResult.parsed.sentimentScore.toFixed(2)}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Counts */}
                      <div className="grid grid-cols-3 gap-4 mt-6">
                        <div className="bg-green-50 rounded-lg p-4 text-center">
                          <div className="text-xl font-bold text-green-600">{sentimentResult.parsed.positiveCount ?? 0}</div>
                          <div className="text-xs text-green-600">Positivas</div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-4 text-center">
                          <div className="text-xl font-bold text-gray-600">{sentimentResult.parsed.neutralCount ?? 0}</div>
                          <div className="text-xs text-gray-600">Neutrales</div>
                        </div>
                        <div className="bg-red-50 rounded-lg p-4 text-center">
                          <div className="text-xl font-bold text-red-600">{sentimentResult.parsed.negativeCount ?? 0}</div>
                          <div className="text-xs text-red-600">Negativas</div>
                        </div>
                      </div>
                    </div>

                    {/* Key Themes */}
                    {sentimentResult.parsed.keyThemes && sentimentResult.parsed.keyThemes.length > 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                        <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Temas clave</h2>
                        <div className="flex flex-wrap gap-2">
                          {sentimentResult.parsed.keyThemes.map((theme, i) => (
                            <span key={i} className="bg-[#030568]/10 text-[#030568] px-3 py-1.5 rounded-full text-xs font-medium">
                              {theme}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Strengths & Concerns */}
                    <div className="grid gap-6 md:grid-cols-2">
                      {sentimentResult.parsed.strengths && sentimentResult.parsed.strengths.length > 0 && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                          <h2 className="text-xs tracking-widest uppercase text-green-700 mb-4">Fortalezas</h2>
                          <ul className="space-y-2">
                            {sentimentResult.parsed.strengths.map((s, i) => (
                              <li key={i} className="text-sm text-green-800 flex items-start gap-2">
                                <span className="text-green-500 mt-0.5">+</span>
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {sentimentResult.parsed.concerns && sentimentResult.parsed.concerns.length > 0 && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                          <h2 className="text-xs tracking-widest uppercase text-red-700 mb-4">Preocupaciones</h2>
                          <ul className="space-y-2">
                            {sentimentResult.parsed.concerns.map((c, i) => (
                              <li key={i} className="text-sm text-red-800 flex items-start gap-2">
                                <span className="text-red-500 mt-0.5">!</span>
                                {c}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Alerts from AI */}
                    {sentimentResult.parsed.alerts && sentimentResult.parsed.alerts.length > 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                        <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Alertas detectadas por IA</h2>
                        <div className="space-y-3">
                          {sentimentResult.parsed.alerts.map((a, i) => {
                            const colors = getAlertColor(a.level);
                            return (
                              <div key={i} className={`${colors.bg} border ${colors.border} rounded-lg px-4 py-3 flex items-center gap-3`}>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors.badge}`}>
                                  {a.level}
                                </span>
                                <span className={`text-sm ${colors.text}`}>{a.message}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Summary */}
                    {sentimentResult.parsed.summary && (
                      <div className="bg-[#030568]/5 border border-[#030568]/20 rounded-lg p-6">
                        <h2 className="text-xs tracking-widest uppercase text-[#030568] mb-3">Resumen</h2>
                        <p className="text-sm text-gray-700 leading-relaxed">{sentimentResult.parsed.summary}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">Resultado del analisis</h2>
                    <pre className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4">
                      {sentimentResult.raw}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* === TRENDS TAB === */}
        {activeTab === 'trends' && (
          <div>
            {/* Search */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
              <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Ver tendencias</h2>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">ID del profesor:</label>
                  <input
                    type="text"
                    value={selectedProfessorId}
                    onChange={(e) => setSelectedProfessorId(e.target.value)}
                    placeholder="Ingrese el GUID del profesor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => handleLoadTrends(selectedProfessorId)}
                    disabled={loadingTrends || !selectedProfessorId}
                    className="bg-[#030568] hover:bg-[#030568]/80 disabled:bg-gray-300 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm whitespace-nowrap"
                  >
                    {loadingTrends ? 'Cargando...' : 'Ver tendencias'}
                  </button>
                </div>
              </div>
            </div>

            {loadingTrends && (
              <div className="text-center py-12">
                <div className="inline-block w-8 h-8 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-sm text-gray-600">Cargando tendencias...</p>
              </div>
            )}

            {trends && (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
                    <div className={`text-xl font-bold ${getTrendColor(trends.trend)}`}>
                      {getTrendLabel(trends.trend)}
                    </div>
                    <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Tendencia</div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
                    <div className="text-2xl font-bold text-[#030568]">{trends.overallAverage}/5</div>
                    <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Promedio general</div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
                    <div className="text-2xl font-bold text-green-600">{trends.highestScore}/5</div>
                    <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Mayor puntaje</div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
                    <div className="text-2xl font-bold text-red-600">{trends.lowestScore}/5</div>
                    <div className="text-xs tracking-widest uppercase text-gray-500 mt-1">Menor puntaje</div>
                  </div>
                </div>

                {/* Trend Chart (simple bar visualization) */}
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                  <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-4">
                    Historial de puntajes - {trends.professorName}
                  </h2>
                  <div className="space-y-3">
                    {trends.trendData.map((point, i) => (
                      <div key={i} className="flex items-center gap-4">
                        <div className="text-xs text-gray-500 w-24 shrink-0">{point.date}</div>
                        <div className="flex-1">
                          <div className="w-full bg-gray-100 rounded-full h-6 relative overflow-hidden">
                            <div
                              className={`h-6 rounded-full transition-all ${
                                point.averageScore >= 4.0
                                  ? 'bg-green-400'
                                  : point.averageScore >= 3.0
                                  ? 'bg-yellow-400'
                                  : point.averageScore >= 2.0
                                  ? 'bg-orange-400'
                                  : 'bg-red-400'
                              }`}
                              style={{ width: `${(point.averageScore / 5) * 100}%` }}
                            />
                            <div className="absolute inset-0 flex items-center px-3">
                              <span className="text-xs font-medium text-gray-800">
                                {point.averageScore}/5
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 w-32 shrink-0 text-right truncate" title={point.subject}>
                          {point.subject}
                        </div>
                        <div className="text-xs text-gray-400 w-12 shrink-0 text-right">
                          {point.questionsAnswered}p
                        </div>
                      </div>
                    ))}
                  </div>
                  {trends.trendData.length === 0 && (
                    <div className="text-center py-8 text-gray-500 text-sm">
                      No hay datos de tendencias disponibles.
                    </div>
                  )}
                </div>

                {/* Quick actions */}
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setActiveTab('sentiment');
                      handleAnalyzeSentiment(trends.professorId);
                    }}
                    className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors text-sm"
                  >
                    Analizar sentimiento de este profesor
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
