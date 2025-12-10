import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { EvaluationSession, BaseQuestionAnswer, CustomQuestionAnswer, CutSummary, SubjectSummary } from '../types';

interface ProfessorStats {
  professorId: string;
  professorName: string;
  totalEvaluations: number;
  completedEvaluations: number;
  averageResponseQuality: number; // Basado en completitud de respuestas
  totalResponses: number;
  totalQuestions: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658'];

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

      // Calculate stats per professor basado en calidad de respuestas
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
        
        // Calcular respuestas completas
        let totalResponses = 0;
        let totalQuestions = 0;
        
        completedSessions.forEach(session => {
          const sessionBaseAnswers = baseAns.filter(a => a.evaluationSessionId === session.id);
          const sessionCustomAnswers = customAns.filter(a => a.evaluationSessionId === session.id);

          // Contar respuestas con contenido (texto o score)
          const baseWithContent = sessionBaseAnswers.filter(a => {
            // Check if studentAnswer exists and is a string before calling trim()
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
          // Calcular calidad promedio basada en completitud de respuestas
          const responseQuality = data.totalQuestions > 0 
            ? (data.totalResponses / data.totalQuestions) * 100 
            : 0;
          
          return {
            professorId: id,
            professorName: data.name,
            totalEvaluations: data.total,
            completedEvaluations: data.completed,
            averageResponseQuality: Math.round(responseQuality * 10) / 10, // Redondear a 1 decimal
            totalResponses: data.totalResponses,
            totalQuestions: data.totalQuestions
          };
        })
        .filter(s => s.totalEvaluations > 0)
        .sort((a, b) => b.totalEvaluations - a.totalEvaluations)
        .slice(0, 10);

      setProfessorStats(stats);

      // Calcular datos de calidad de respuestas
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

      // Status distribution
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
    return <div className="max-w-6xl mx-auto p-4">Cargando reportes...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Reportes y Análisis</h1>
      <p className="text-gray-600 mb-8">
        Visualización de datos y métricas del sistema de evaluación docente
      </p>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="p-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg text-white shadow-lg">
          <div className="text-sm opacity-80">Total Evaluaciones</div>
          <div className="text-4xl font-bold mt-2">{sessions.length}</div>
        </div>
        <div className="p-6 bg-gradient-to-br from-pink-400 to-red-500 rounded-lg text-white shadow-lg">
          <div className="text-sm opacity-80">Profesores Evaluados</div>
          <div className="text-4xl font-bold mt-2">{professorStats.length}</div>
        </div>
        <div className="p-6 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-lg text-white shadow-lg">
          <div className="text-sm opacity-80">Completadas</div>
          <div className="text-4xl font-bold mt-2">
            {sessions.filter(s => s.status === 'COMPLETED').length}
          </div>
        </div>
        <div className="p-6 bg-gradient-to-br from-green-400 to-cyan-300 rounded-lg text-white shadow-lg">
          <div className="text-sm opacity-80">Tasa de Completitud</div>
          <div className="text-4xl font-bold mt-2">
            {sessions.length > 0 ? Math.round((sessions.filter(s => s.status === 'COMPLETED').length / sessions.length) * 100) : 0}%
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Top 10 Professors by Evaluations */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Top 10 Profesores - Evaluaciones</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={professorStats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="professorName"
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
                fontSize={12}
              />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="totalEvaluations" fill="#8884d8" name="Evaluaciones" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution Pie */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Distribución por Estado</h2>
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
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Response Quality Line Chart */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Calidad de Respuestas por Profesor</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={professorStats.slice(0, 8)}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="professorName"
              angle={-45}
              textAnchor="end"
              height={100}
              interval={0}
              fontSize={12}
            />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="averageResponseQuality"
              stroke="#82ca9d"
              strokeWidth={2}
              name="Calidad de Respuestas (%)"
              dot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
        <p className="text-sm text-gray-500 mt-4 text-center">
          * Porcentaje de respuestas completas vs total de preguntas
        </p>
      </div>

      {/* Response Quality Distribution */}
      {responseQualityData.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-8">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Distribución de Calidad de Respuestas</h2>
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
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Professor Stats Table */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Detalle de Estadísticas por Profesor</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total Evaluaciones</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Completadas</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Calidad de Respuestas</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {professorStats.map((stat) => {
                const qualityColor = stat.averageResponseQuality >= 90 ? '#16a34a' : 
                                   stat.averageResponseQuality >= 70 ? '#ca8a04' : '#dc2626';
                const qualityLabel = stat.averageResponseQuality >= 90 ? 'Excelente' : 
                                    stat.averageResponseQuality >= 70 ? 'Buena' : 
                                    stat.averageResponseQuality >= 50 ? 'Regular' : 'Baja';
                const qualityBg = stat.averageResponseQuality >= 90 ? '#dcfce7' : 
                                 stat.averageResponseQuality >= 70 ? '#fef9c3' : 
                                 stat.averageResponseQuality >= 50 ? '#fef3c7' : '#fee2e2';
                const qualityText = stat.averageResponseQuality >= 90 ? '#166534' : 
                                   stat.averageResponseQuality >= 70 ? '#854d0e' : 
                                   stat.averageResponseQuality >= 50 ? '#92400e' : '#991b1b';
                
                return (
                  <tr key={stat.professorId}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{stat.professorName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">{stat.totalEvaluations}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">{stat.completedEvaluations}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-bold" style={{ color: qualityColor }}>
                      {stat.averageResponseQuality.toFixed(1)}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                      <span
                        className="px-3 py-1 rounded-full text-sm font-semibold"
                        style={{
                          backgroundColor: qualityBg,
                          color: qualityText
                        }}
                      >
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
      <div className="mt-8 flex justify-center gap-4">
        <button
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          onClick={() => alert('Funcionalidad de exportación a PDF próximamente')}
        >
          📄 Exportar a PDF
        </button>
        <button
          className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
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
          📊 Exportar a CSV
        </button>
      </div>

      {/* Cut Summaries Section */}
      <div className="mt-12">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Resúmenes de Corte</h2>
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
              {cutSummaries.slice(0, 5).map((summary) => (
                <tr key={summary.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.cut?.cutNumber || summary.cutId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.subject?.name || summary.subjectId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={summary.summary}>
                    {summary.summary}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.totalTokens}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(summary.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {cutSummaries.length === 0 && (
            <div className="p-4 text-center text-gray-500">No hay resúmenes de corte disponibles</div>
          )}
        </div>
      </div>

      {/* Subject Summaries Section */}
      <div className="mt-12">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Resúmenes de Asignatura</h2>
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
              {subjectSummaries.slice(0, 5).map((summary) => (
                <tr key={summary.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.subject?.name || summary.subjectId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={summary.finalSummary}>
                    {summary.finalSummary}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {summary.totalTokens}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(summary.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {subjectSummaries.length === 0 && (
            <div className="p-4 text-center text-gray-500">No hay resúmenes de asignatura disponibles</div>
          )}
        </div>
      </div>
    </div>
  );
}
