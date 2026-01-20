import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { EvaluationSession, BaseQuestionAnswer, CustomQuestionAnswer, CutSummary, SubjectSummary } from '../../types';

interface ProfessorStats {
  professorId: string;
  professorName: string;
  totalEvaluations: number;
  completedEvaluations: number;
  averageResponseQuality: number;
  totalResponses: number;
  totalQuestions: number;
}

const COLORS = ['#ff5722', '#ff8a65', '#ffab91', '#ffccbc', '#0088FE', '#00C49F', '#FFBB28'];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<EvaluationSession[]>([]);
  const [cutSummaries, setCutSummaries] = useState<CutSummary[]>([]);
  const [subjectSummaries, setSubjectSummaries] = useState<SubjectSummary[]>([]);
  const [professorStats, setProfessorStats] = useState<ProfessorStats[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [responseQualityData, setResponseQualityData] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [professorsRes, sessionsRes, baseAnswersRes, customAnswersRes, cutSummariesRes, subjectSummariesRes] = await Promise.all([
        apiClient.getProfessors(1, 1000),
        apiClient.getEvaluationSessions(1, 1000),
        apiClient.getBaseQuestionAnswers(1, 10000),
        apiClient.getCustomQuestionAnswers(1, 10000),
        apiClient.getCutSummaries(1, 1000),
        apiClient.getSubjectSummaries(1, 1000),
      ]);

      const profs = professorsRes.items || [];
      const sess = sessionsRes.items || [];
      const baseAns: BaseQuestionAnswer[] = baseAnswersRes.items || [];
      const customAns: CustomQuestionAnswer[] = customAnswersRes.items || [];
      const cutSums = cutSummariesRes.items || [];
      const subjectSums = subjectSummariesRes.items || [];

      setSessions(sess);
      setCutSummaries(cutSums);
      setSubjectSummaries(subjectSums);

      const statsMap = new Map<string, {
        total: number;
        completed: number;
        name: string;
        totalResponses: number;
        totalQuestions: number;
      }>();

      profs.forEach(prof => {
        const profSessions = sess.filter(s => s.professorId === prof.id);
        const completedSessions = profSessions.filter(s => s.status === 'COMPLETED');

        let totalResponses = 0;
        let totalQuestions = 0;

        completedSessions.forEach(session => {
          const sessionBaseAnswers = baseAns.filter(a => a.evaluationSessionId === session.id);
          const sessionCustomAnswers = customAns.filter(a => a.evaluationSessionId === session.id);

          const baseWithContent = sessionBaseAnswers.filter(a => {
            if ('studentAnswer' in a && typeof a.studentAnswer === 'string' && a.studentAnswer) {
              return a.studentAnswer.trim().length > 0;
            }
            return a.score !== null;
          }).length;
          const customWithContent = sessionCustomAnswers.filter(a =>
            a.studentAnswer && a.studentAnswer.trim().length > 0
          ).length;

          totalResponses += baseWithContent + customWithContent;
          totalQuestions += sessionBaseAnswers.length + sessionCustomAnswers.length;
        });

        statsMap.set(prof.id, {
          total: profSessions.length,
          completed: completedSessions.length,
          name: prof.fullName || 'Sin nombre',
          totalResponses,
          totalQuestions
        });
      });

      const stats: ProfessorStats[] = Array.from(statsMap.entries())
        .map(([id, data]) => {
          const responseQuality = data.totalQuestions > 0
            ? (data.totalResponses / data.totalQuestions) * 100
            : 0;

          return {
            professorId: id,
            professorName: data.name,
            totalEvaluations: data.total,
            completedEvaluations: data.completed,
            averageResponseQuality: Math.round(responseQuality * 10) / 10,
            totalResponses: data.totalResponses,
            totalQuestions: data.totalQuestions
          };
        })
        .filter(s => s.totalEvaluations > 0)
        .sort((a, b) => b.totalEvaluations - a.totalEvaluations)
        .slice(0, 10);

      setProfessorStats(stats);

      const qualityCategories = {
        'Excelente (90-100%)': stats.filter(s => s.averageResponseQuality >= 90).length,
        'Buena (70-89%)': stats.filter(s => s.averageResponseQuality >= 70 && s.averageResponseQuality < 90).length,
        'Regular (50-69%)': stats.filter(s => s.averageResponseQuality >= 50 && s.averageResponseQuality < 70).length,
        'Baja (<50%)': stats.filter(s => s.averageResponseQuality < 50).length,
      };

      setResponseQualityData([
        { name: 'Excelente (90-100%)', value: qualityCategories['Excelente (90-100%)'] },
        { name: 'Buena (70-89%)', value: qualityCategories['Buena (70-89%)'] },
        { name: 'Regular (50-69%)', value: qualityCategories['Regular (50-69%)'] },
        { name: 'Baja (<50%)', value: qualityCategories['Baja (<50%)'] },
      ].filter(d => d.value > 0));

      const statusCounts = {
        SCHEDULED: sess.filter(s => s.status === 'SCHEDULED').length,
        IN_PROGRESS: sess.filter(s => s.status === 'IN_PROGRESS').length,
        COMPLETED: sess.filter(s => s.status === 'COMPLETED').length,
        CANCELED: sess.filter(s => s.status === 'CANCELED').length,
      };

      setStatusData([
        { name: 'Programadas', value: statusCounts.SCHEDULED },
        { name: 'En Progreso', value: statusCounts.IN_PROGRESS },
        { name: 'Completadas', value: statusCounts.COMPLETED },
        { name: 'Canceladas', value: statusCounts.CANCELED },
      ].filter(d => d.value > 0));

    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-400">Cargando reportes...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/95 to-[#0a0a0a]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#ff5722] uppercase mb-3">
            Analytics & Insights
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            REPORTES Y ANÁLISIS
          </h1>
          <p className="text-gray-400 text-sm max-w-2xl">
            Visualización de datos y métricas del sistema de evaluación docente
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-6 bg-gradient-to-br from-[#ff5722] to-[#ff8a65] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Total Evaluaciones</div>
            <div className="text-4xl font-bold mt-2">{sessions.length}</div>
          </div>
          <div className="p-6 bg-gradient-to-br from-[#ff8a65] to-[#ffab91] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Profesores Evaluados</div>
            <div className="text-4xl font-bold mt-2">{professorStats.length}</div>
          </div>
          <div className="p-6 bg-gradient-to-br from-[#0088FE] to-[#00C49F] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Completadas</div>
            <div className="text-4xl font-bold mt-2">
              {sessions.filter(s => s.status === 'COMPLETED').length}
            </div>
          </div>
          <div className="p-6 bg-gradient-to-br from-[#00C49F] to-[#FFBB28] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Tasa de Completitud</div>
            <div className="text-4xl font-bold mt-2">
              {sessions.length > 0 ? Math.round((sessions.filter(s => s.status === 'COMPLETED').length / sessions.length) * 100) : 0}%
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Top 10 Professors */}
          <div className="bg-[#111111] border border-gray-800 p-6 rounded-lg">
            <h2 className="text-xs tracking-widest uppercase text-gray-400 mb-6">Top 10 Profesores - Evaluaciones</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={professorStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="professorName"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  interval={0}
                  fontSize={12}
                  stroke="#9ca3af"
                />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff' }}
                />
                <Legend />
                <Bar dataKey="totalEvaluations" fill="#ff5722" name="Evaluaciones" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Status Distribution */}
          <div className="bg-[#111111] border border-gray-800 p-6 rounded-lg">
            <h2 className="text-xs tracking-widest uppercase text-gray-400 mb-6">Distribución por Estado</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Response Quality Line Chart */}
        <div className="bg-[#111111] border border-gray-800 p-6 rounded-lg mb-8">
          <h2 className="text-xs tracking-widest uppercase text-gray-400 mb-6">Calidad de Respuestas por Profesor</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={professorStats.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="professorName"
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
                fontSize={12}
                stroke="#9ca3af"
              />
              <YAxis domain={[0, 100]} stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff' }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="averageResponseQuality"
                stroke="#00C49F"
                strokeWidth={2}
                name="Calidad de Respuestas (%)"
                dot={{ r: 5, fill: '#00C49F' }}
              />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-gray-500 mt-4 text-center">
            * Porcentaje de respuestas completas vs total de preguntas
          </p>
        </div>

        {/* Response Quality Distribution */}
        {responseQualityData.length > 0 && (
          <div className="bg-[#111111] border border-gray-800 p-6 rounded-lg mb-8">
            <h2 className="text-xs tracking-widest uppercase text-gray-400 mb-6">Distribución de Calidad de Respuestas</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={responseQualityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {responseQualityData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Professor Stats Table */}
        <div className="bg-[#111111] border border-gray-800 rounded-lg overflow-hidden mb-8">
          <div className="p-6 border-b border-gray-800">
            <h2 className="text-xs tracking-widest uppercase text-gray-400">Detalle de Estadísticas por Profesor</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Profesor</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">Total Evaluaciones</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">Completadas</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">Calidad</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">Estado</th>
                </tr>
              </thead>
              <tbody>
                {professorStats.map((stat) => {
                  const qualityColor = stat.averageResponseQuality >= 90 ? '#10b981' :
                                     stat.averageResponseQuality >= 70 ? '#f59e0b' : '#ef4444';
                  const qualityLabel = stat.averageResponseQuality >= 90 ? 'Excelente' :
                                      stat.averageResponseQuality >= 70 ? 'Buena' :
                                      stat.averageResponseQuality >= 50 ? 'Regular' : 'Baja';
                  const qualityBg = stat.averageResponseQuality >= 90 ? 'bg-green-500/20' :
                                   stat.averageResponseQuality >= 70 ? 'bg-yellow-500/20' :
                                   stat.averageResponseQuality >= 50 ? 'bg-orange-500/20' : 'bg-red-500/20';
                  const qualityText = stat.averageResponseQuality >= 90 ? 'text-green-400' :
                                     stat.averageResponseQuality >= 70 ? 'text-yellow-400' :
                                     stat.averageResponseQuality >= 50 ? 'text-orange-400' : 'text-red-400';

                  return (
                    <tr key={stat.professorId} className="border-b border-gray-800 hover:bg-[#1a1a1a] transition-colors">
                      <td className="px-6 py-4 text-sm text-white">{stat.professorName}</td>
                      <td className="px-6 py-4 text-center text-sm text-gray-400">{stat.totalEvaluations}</td>
                      <td className="px-6 py-4 text-center text-sm text-gray-400">{stat.completedEvaluations}</td>
                      <td className="px-6 py-4 text-center text-sm font-bold" style={{ color: qualityColor }}>
                        {stat.averageResponseQuality.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${qualityBg} ${qualityText}`}>
                          {qualityLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Export Actions */}
        <div className="flex justify-center gap-4 mb-12">
          <button
            className="bg-[#ff5722] hover:bg-[#ff5722]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            onClick={() => alert('Funcionalidad de exportación a PDF próximamente')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Exportar a PDF
          </button>
          <button
            className="bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            onClick={() => {
              const csv = [
                ['Profesor', 'Total Evaluaciones', 'Completadas', 'Calidad de Respuestas (%)', 'Total Respuestas', 'Total Preguntas'],
                ...professorStats.map(s => [
                  s.professorName,
                  s.totalEvaluations,
                  s.completedEvaluations,
                  s.averageResponseQuality.toFixed(1),
                  s.totalResponses,
                  s.totalQuestions
                ])
              ].map(row => row.join(',')).join('\n');

              const blob = new Blob([csv], { type: 'text/csv' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'reporte-profesores.csv';
              a.click();
              window.URL.revokeObjectURL(url);
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Exportar a CSV
          </button>
        </div>

        {/* Cut Summaries */}
        <div className="bg-[#111111] border border-gray-800 rounded-lg overflow-hidden mb-8">
          <div className="p-6 border-b border-gray-800">
            <h2 className="text-xs tracking-widest uppercase text-gray-400">Resúmenes de Corte</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Corte</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Profesor</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Asignatura</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Resumen</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Tokens</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {cutSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">
                      No hay resúmenes de corte disponibles
                    </td>
                  </tr>
                ) : (
                  cutSummaries.slice(0, 5).map((summary) => (
                    <tr key={summary.id} className="border-b border-gray-800 hover:bg-[#1a1a1a] transition-colors">
                      <td className="px-6 py-4 text-sm text-white">
                        {summary.cut?.cutNumber || summary.cutId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {summary.subject?.name || summary.subjectId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400 max-w-xs truncate" title={summary.summary}>
                        {summary.summary}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {summary.totalTokens}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {new Date(summary.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Subject Summaries */}
        <div className="bg-[#111111] border border-gray-800 rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-800">
            <h2 className="text-xs tracking-widest uppercase text-gray-400">Resúmenes de Asignatura</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Asignatura</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Profesor</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Resumen Final</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Tokens</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {subjectSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                      No hay resúmenes de asignatura disponibles
                    </td>
                  </tr>
                ) : (
                  subjectSummaries.slice(0, 5).map((summary) => (
                    <tr key={summary.id} className="border-b border-gray-800 hover:bg-[#1a1a1a] transition-colors">
                      <td className="px-6 py-4 text-sm text-white">
                        {summary.subject?.name || summary.subjectId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400 max-w-xs truncate" title={summary.finalSummary}>
                        {summary.finalSummary}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {summary.totalTokens}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {new Date(summary.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
