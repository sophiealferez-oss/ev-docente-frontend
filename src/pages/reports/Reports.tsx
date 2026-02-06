import { useState, useEffect, useRef } from 'react';
import { apiClient } from '../../services/api';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { EvaluationSession, BaseQuestionAnswer, CustomQuestionAnswer, CutSummary, SubjectSummary } from '../../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

interface ProfessorStats {
  professorId: string;
  professorName: string;
  totalEvaluations: number;
  completedEvaluations: number;
  averageResponseQuality: number;
  totalResponses: number;
  totalQuestions: number;
}

const COLORS = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [sessions, setSessions] = useState<EvaluationSession[]>([]);
  const [cutSummaries, setCutSummaries] = useState<CutSummary[]>([]);
  const [subjectSummaries, setSubjectSummaries] = useState<SubjectSummary[]>([]);
  const [professorStats, setProfessorStats] = useState<ProfessorStats[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [responseQualityData, setResponseQualityData] = useState<any[]>([]);

  const chartsRef = useRef<HTMLDivElement>(null);
  const barChartRef = useRef<HTMLDivElement>(null);
  const pieChartRef = useRef<HTMLDivElement>(null);
  const lineChartRef = useRef<HTMLDivElement>(null);
  const qualityPieRef = useRef<HTMLDivElement>(null);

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

  // ─── Capturar SVG de Recharts como imagen PNG base64 ───
  const captureChart = async (ref: React.RefObject<HTMLDivElement | null>): Promise<string | null> => {
    if (!ref.current) return null;
    const svgEl = ref.current.querySelector('svg');
    if (!svgEl) return null;

    // Serializar SVG a string
    const serializer = new XMLSerializer();
    const svgClone = svgEl.cloneNode(true) as SVGElement;
    // Fijar dimensiones explícitas
    const rect = svgEl.getBoundingClientRect();
    svgClone.setAttribute('width', String(rect.width));
    svgClone.setAttribute('height', String(rect.height));
    // Añadir fondo blanco
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('width', '100%');
    bgRect.setAttribute('height', '100%');
    bgRect.setAttribute('fill', '#ffffff');
    svgClone.insertBefore(bgRect, svgClone.firstChild);

    const svgStr = serializer.serializeToString(svgClone);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    return new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2;
        canvas.width = rect.width * scale;
        canvas.height = rect.height * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, rect.width, rect.height);
        }
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  };

  // ─── EXPORTAR PDF CON GRÁFICOS ───
  const exportPDF = async () => {
    setExporting(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageW = pdf.internal.pageSize.getWidth();
      const margin = 14;
      const contentW = pageW - margin * 2;
      let y = 15;

      // ── Header ──
      pdf.setFillColor(3, 5, 104);
      pdf.rect(0, 0, pageW, 38, 'F');
      pdf.setTextColor(250, 204, 21);
      pdf.setFontSize(10);
      pdf.text('UNIVERSITARIA DE COLOMBIA', margin, 12);
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(20);
      pdf.text('Reporte de Evaluación Docente', margin, 25);
      pdf.setFontSize(9);
      pdf.text(`Generado: ${new Date().toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })}`, margin, 33);
      y = 46;

      // ── Resumen ──
      pdf.setTextColor(3, 5, 104);
      pdf.setFontSize(13);
      pdf.text('Resumen General', margin, y);
      y += 8;

      const totalEval = sessions.length;
      const completed = sessions.filter(s => s.status === 'COMPLETED').length;
      const rate = totalEval > 0 ? Math.round((completed / totalEval) * 100) : 0;

      const summaryData = [
        ['Total Evaluaciones', String(totalEval)],
        ['Profesores Evaluados', String(professorStats.length)],
        ['Completadas', String(completed)],
        ['Tasa de Completitud', `${rate}%`],
      ];
      autoTable(pdf, {
        startY: y,
        head: [['Indicador', 'Valor']],
        body: summaryData,
        theme: 'grid',
        headStyles: { fillColor: [3, 5, 104], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold' } },
        margin: { left: margin, right: margin },
      });
      y = (pdf as any).lastAutoTable.finalY + 10;

      // ── Gráfico: Top Profesores ──
      const barImg = await captureChart(barChartRef);
      if (barImg) {
        if (y + 75 > pdf.internal.pageSize.getHeight() - 20) { pdf.addPage(); y = 15; }
        pdf.setTextColor(3, 5, 104);
        pdf.setFontSize(12);
        pdf.text('Top 10 Profesores - Evaluaciones', margin, y);
        y += 5;
        pdf.addImage(barImg, 'PNG', margin, y, contentW / 2 + 10, 65);

        // Gráfico: Distribución por Estado al lado
        const pieImg = await captureChart(pieChartRef);
        if (pieImg) {
          pdf.text('Distribución por Estado', margin + contentW / 2 + 18, y - 5);
          pdf.addImage(pieImg, 'PNG', margin + contentW / 2 + 15, y, contentW / 2 - 15, 65);
        }
        y += 72;
      }

      // ── Gráfico: Calidad de Respuestas ──
      const lineImg = await captureChart(lineChartRef);
      if (lineImg) {
        if (y + 80 > pdf.internal.pageSize.getHeight() - 20) { pdf.addPage(); y = 15; }
        pdf.setTextColor(3, 5, 104);
        pdf.setFontSize(12);
        pdf.text('Calidad de Respuestas por Profesor', margin, y);
        y += 5;
        pdf.addImage(lineImg, 'PNG', margin, y, contentW, 65);
        y += 72;
      }

      // ── Tabla: Estadísticas por profesor ──
      if (y + 30 > pdf.internal.pageSize.getHeight() - 20) { pdf.addPage(); y = 15; }
      pdf.setTextColor(3, 5, 104);
      pdf.setFontSize(13);
      pdf.text('Detalle de Estadísticas por Profesor', margin, y);
      y += 6;

      autoTable(pdf, {
        startY: y,
        head: [['Profesor', 'Total Eval.', 'Completadas', 'Calidad (%)', 'Estado']],
        body: professorStats.map(s => {
          const label = s.averageResponseQuality >= 90 ? 'Excelente' :
                        s.averageResponseQuality >= 70 ? 'Buena' :
                        s.averageResponseQuality >= 50 ? 'Regular' : 'Baja';
          return [s.professorName, String(s.totalEvaluations), String(s.completedEvaluations), `${s.averageResponseQuality.toFixed(1)}%`, label];
        }),
        theme: 'striped',
        headStyles: { fillColor: [3, 5, 104], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: margin, right: margin },
      });
      y = (pdf as any).lastAutoTable.finalY + 10;

      // ── Tabla: Resúmenes de Corte ──
      if (cutSummaries.length > 0) {
        if (y + 30 > pdf.internal.pageSize.getHeight() - 20) { pdf.addPage(); y = 15; }
        pdf.setTextColor(3, 5, 104);
        pdf.setFontSize(13);
        pdf.text('Resúmenes de Corte', margin, y);
        y += 6;

        autoTable(pdf, {
          startY: y,
          head: [['Corte', 'Profesor', 'Asignatura', 'Resumen', 'Fecha']],
          body: cutSummaries.slice(0, 10).map(s => [
            String(s.cut?.cutNumber || s.cutId.substring(0, 8)),
            s.professor?.fullName || s.professorId.substring(0, 8),
            s.subject?.name || s.subjectId.substring(0, 8),
            (s.summary || '').substring(0, 80) + ((s.summary || '').length > 80 ? '...' : ''),
            new Date(s.createdAt).toLocaleDateString(),
          ]),
          theme: 'striped',
          headStyles: { fillColor: [3, 5, 104], textColor: 255, fontStyle: 'bold' },
          styles: { fontSize: 8, cellPadding: 3 },
          columnStyles: { 3: { cellWidth: 55 } },
          margin: { left: margin, right: margin },
        });
        y = (pdf as any).lastAutoTable.finalY + 10;
      }

      // ── Tabla: Resúmenes de Asignatura ──
      if (subjectSummaries.length > 0) {
        if (y + 30 > pdf.internal.pageSize.getHeight() - 20) { pdf.addPage(); y = 15; }
        pdf.setTextColor(3, 5, 104);
        pdf.setFontSize(13);
        pdf.text('Resúmenes de Asignatura', margin, y);
        y += 6;

        autoTable(pdf, {
          startY: y,
          head: [['Asignatura', 'Profesor', 'Resumen Final', 'Fecha']],
          body: subjectSummaries.slice(0, 10).map(s => [
            s.subject?.name || s.subjectId.substring(0, 8),
            s.professor?.fullName || s.professorId.substring(0, 8),
            (s.finalSummary || '').substring(0, 100) + ((s.finalSummary || '').length > 100 ? '...' : ''),
            new Date(s.createdAt).toLocaleDateString(),
          ]),
          theme: 'striped',
          headStyles: { fillColor: [3, 5, 104], textColor: 255, fontStyle: 'bold' },
          styles: { fontSize: 8, cellPadding: 3 },
          columnStyles: { 2: { cellWidth: 65 } },
          margin: { left: margin, right: margin },
        });
      }

      // ── Footer en todas las páginas ──
      const totalPages = pdf.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(150);
        pdf.text(`Página ${i} de ${totalPages}  —  Sistema de Evaluación Docente  —  Universitaria de Colombia`, pageW / 2, pdf.internal.pageSize.getHeight() - 8, { align: 'center' });
      }

      pdf.save('reporte-evaluacion-docente.pdf');
    } catch (err) {
      console.error('Error exportando PDF:', err);
      alert('Error al generar el PDF. Intente de nuevo.');
    } finally {
      setExporting(false);
    }
  };

  // ─── EXPORTAR EXCEL CON GRÁFICOS ───
  const exportExcel = async () => {
    setExporting(true);
    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = 'Sistema de Evaluación Docente';
      wb.created = new Date();

      // ── Hoja 1: Resumen ──
      const wsResumen = wb.addWorksheet('Resumen', { properties: { tabColor: { argb: '030568' } } });
      wsResumen.columns = [
        { header: 'Indicador', key: 'ind', width: 30 },
        { header: 'Valor', key: 'val', width: 20 },
      ];
      const headerStyle: Partial<ExcelJS.Style> = { font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF030568' } }, alignment: { horizontal: 'center' } };
      wsResumen.getRow(1).eachCell(c => { Object.assign(c.style, headerStyle); });

      const totalEval = sessions.length;
      const completed = sessions.filter(s => s.status === 'COMPLETED').length;
      const rate = totalEval > 0 ? Math.round((completed / totalEval) * 100) : 0;

      wsResumen.addRow({ ind: 'Total Evaluaciones', val: totalEval });
      wsResumen.addRow({ ind: 'Profesores Evaluados', val: professorStats.length });
      wsResumen.addRow({ ind: 'Completadas', val: completed });
      wsResumen.addRow({ ind: 'Tasa de Completitud', val: `${rate}%` });
      wsResumen.addRow({});

      // Distribución por estado
      wsResumen.addRow({ ind: 'DISTRIBUCIÓN POR ESTADO', val: '' });
      wsResumen.getRow(wsResumen.rowCount).eachCell(c => { c.font = { bold: true, size: 11, color: { argb: 'FF030568' } }; });
      statusData.forEach(d => wsResumen.addRow({ ind: d.name, val: d.value }));

      // Gráfico de barras en hoja Resumen
      const barImg = await captureChart(barChartRef);
      if (barImg) {
        const imgId = wb.addImage({ base64: barImg.split(',')[1], extension: 'png' });
        wsResumen.addImage(imgId, { tl: { col: 3, row: 1 }, ext: { width: 480, height: 280 } });
      }

      const pieImg = await captureChart(pieChartRef);
      if (pieImg) {
        const imgId = wb.addImage({ base64: pieImg.split(',')[1], extension: 'png' });
        wsResumen.addImage(imgId, { tl: { col: 3, row: 16 }, ext: { width: 400, height: 280 } });
      }

      // ── Hoja 2: Estadísticas por Profesor ──
      const wsProf = wb.addWorksheet('Profesores', { properties: { tabColor: { argb: '2563EB' } } });
      wsProf.columns = [
        { header: 'Profesor', key: 'name', width: 35 },
        { header: 'Total Evaluaciones', key: 'total', width: 20 },
        { header: 'Completadas', key: 'completed', width: 16 },
        { header: 'Calidad (%)', key: 'quality', width: 16 },
        { header: 'Respuestas', key: 'responses', width: 14 },
        { header: 'Preguntas', key: 'questions', width: 14 },
        { header: 'Estado', key: 'status', width: 14 },
      ];
      wsProf.getRow(1).eachCell(c => { Object.assign(c.style, headerStyle); });

      professorStats.forEach(s => {
        const label = s.averageResponseQuality >= 90 ? 'Excelente' :
                      s.averageResponseQuality >= 70 ? 'Buena' :
                      s.averageResponseQuality >= 50 ? 'Regular' : 'Baja';
        const row = wsProf.addRow({
          name: s.professorName,
          total: s.totalEvaluations,
          completed: s.completedEvaluations,
          quality: s.averageResponseQuality,
          responses: s.totalResponses,
          questions: s.totalQuestions,
          status: label,
        });
        // Colorear celda de estado
        const color = s.averageResponseQuality >= 90 ? 'FF10B981' : s.averageResponseQuality >= 70 ? 'FFF59E0B' : s.averageResponseQuality >= 50 ? 'FFF97316' : 'FFEF4444';
        row.getCell('status').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
        row.getCell('status').font = { color: { argb: 'FFFFFFFF' }, bold: true };
        row.getCell('status').alignment = { horizontal: 'center' };
        row.getCell('quality').alignment = { horizontal: 'center' };
      });

      // Gráfico de línea en esta hoja
      const lineImg = await captureChart(lineChartRef);
      if (lineImg) {
        const imgId = wb.addImage({ base64: lineImg.split(',')[1], extension: 'png' });
        wsProf.addImage(imgId, { tl: { col: 0, row: professorStats.length + 3 }, ext: { width: 700, height: 300 } });
      }

      const qualImg = await captureChart(qualityPieRef);
      if (qualImg) {
        const imgId = wb.addImage({ base64: qualImg.split(',')[1], extension: 'png' });
        wsProf.addImage(imgId, { tl: { col: 5, row: professorStats.length + 3 }, ext: { width: 400, height: 280 } });
      }

      // ── Hoja 3: Resúmenes de Corte ──
      if (cutSummaries.length > 0) {
        const wsCut = wb.addWorksheet('Resúmenes de Corte', { properties: { tabColor: { argb: '10B981' } } });
        wsCut.columns = [
          { header: 'Corte', key: 'cut', width: 12 },
          { header: 'Profesor', key: 'prof', width: 30 },
          { header: 'Asignatura', key: 'subj', width: 30 },
          { header: 'Resumen', key: 'summary', width: 60 },
          { header: 'Fecha', key: 'date', width: 14 },
        ];
        wsCut.getRow(1).eachCell(c => { Object.assign(c.style, headerStyle); });
        cutSummaries.forEach(s => {
          wsCut.addRow({
            cut: s.cut?.cutNumber || s.cutId.substring(0, 8),
            prof: s.professor?.fullName || s.professorId.substring(0, 8),
            subj: s.subject?.name || s.subjectId.substring(0, 8),
            summary: s.summary || '',
            date: new Date(s.createdAt).toLocaleDateString(),
          });
        });
      }

      // ── Hoja 4: Resúmenes de Asignatura ──
      if (subjectSummaries.length > 0) {
        const wsSubj = wb.addWorksheet('Resúmenes de Asignatura', { properties: { tabColor: { argb: 'F59E0B' } } });
        wsSubj.columns = [
          { header: 'Asignatura', key: 'subj', width: 30 },
          { header: 'Profesor', key: 'prof', width: 30 },
          { header: 'Resumen Final', key: 'summary', width: 70 },
          { header: 'Fecha', key: 'date', width: 14 },
        ];
        wsSubj.getRow(1).eachCell(c => { Object.assign(c.style, headerStyle); });
        subjectSummaries.forEach(s => {
          wsSubj.addRow({
            subj: s.subject?.name || s.subjectId.substring(0, 8),
            prof: s.professor?.fullName || s.professorId.substring(0, 8),
            summary: s.finalSummary || '',
            date: new Date(s.createdAt).toLocaleDateString(),
          });
        });
      }

      const buffer = await wb.xlsx.writeBuffer();
      saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'reporte-evaluacion-docente.xlsx');
    } catch (err) {
      console.error('Error exportando Excel:', err);
      alert('Error al generar el Excel. Intente de nuevo.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando reportes...</div>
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
            backgroundImage: `url('https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Analytics & Insights
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            REPORTES Y ANÁLISIS
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Visualización de datos y métricas del sistema de evaluación docente
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto" ref={chartsRef}>
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-6 bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Total Evaluaciones</div>
            <div className="text-4xl font-bold mt-2">{sessions.length}</div>
          </div>
          <div className="p-6 bg-gradient-to-br from-[#7c3aed] to-[#a78bfa] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Profesores Evaluados</div>
            <div className="text-4xl font-bold mt-2">{professorStats.length}</div>
          </div>
          <div className="p-6 bg-gradient-to-br from-[#059669] to-[#34d399] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Completadas</div>
            <div className="text-4xl font-bold mt-2">
              {sessions.filter(s => s.status === 'COMPLETED').length}
            </div>
          </div>
          <div className="p-6 bg-gradient-to-br from-[#d97706] to-[#fbbf24] rounded-lg text-white shadow-lg">
            <div className="text-xs opacity-80 uppercase tracking-wider">Tasa de Completitud</div>
            <div className="text-4xl font-bold mt-2">
              {sessions.length > 0 ? Math.round((sessions.filter(s => s.status === 'COMPLETED').length / sessions.length) * 100) : 0}%
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Top 10 Professors */}
          <div className="bg-white border border-gray-200 p-6 rounded-lg" ref={barChartRef}>
            <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Top 10 Profesores - Evaluaciones</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={professorStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="professorName" angle={-45} textAnchor="end" height={100} interval={0} fontSize={12} stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', color: '#1f2937', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                <Legend />
                <Bar dataKey="totalEvaluations" fill="#2563eb" name="Evaluaciones" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Status Distribution */}
          <div className="bg-white border border-gray-200 p-6 rounded-lg" ref={pieChartRef}>
            <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Distribución por Estado</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" labelLine={false} label={(entry) => `${entry.name}: ${entry.value}`} outerRadius={80} fill="#8884d8" dataKey="value">
                  {statusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', color: '#1f2937', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Response Quality Line Chart */}
        <div className="bg-white border border-gray-200 p-6 rounded-lg mb-8" ref={lineChartRef}>
          <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Calidad de Respuestas por Profesor</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={professorStats.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="professorName" angle={-45} textAnchor="end" height={100} interval={0} fontSize={12} stroke="#6b7280" />
              <YAxis domain={[0, 100]} stroke="#6b7280" />
              <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', color: '#1f2937', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
              <Legend />
              <Line type="monotone" dataKey="averageResponseQuality" stroke="#2563eb" strokeWidth={3} name="Calidad de Respuestas (%)" dot={{ r: 6, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8, fill: '#1d4ed8', stroke: '#fff', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-gray-500 mt-4 text-center">
            * Porcentaje de respuestas completas vs total de preguntas
          </p>
        </div>

        {/* Response Quality Distribution */}
        {responseQualityData.length > 0 && (
          <div className="bg-white border border-gray-200 p-6 rounded-lg mb-8" ref={qualityPieRef}>
            <h2 className="text-xs tracking-widest uppercase text-gray-600 mb-6">Distribución de Calidad de Respuestas</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={responseQualityData} cx="50%" cy="50%" labelLine={false} label={(entry) => `${entry.name}: ${entry.value}`} outerRadius={80} fill="#8884d8" dataKey="value">
                  {responseQualityData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', color: '#1f2937', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Professor Stats Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xs tracking-widest uppercase text-gray-600">Detalle de Estadísticas por Profesor</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Profesor</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-600 uppercase tracking-wider">Total Evaluaciones</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-600 uppercase tracking-wider">Completadas</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-600 uppercase tracking-wider">Calidad</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-600 uppercase tracking-wider">Estado</th>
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
                    <tr key={stat.professorId} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">{stat.professorName}</td>
                      <td className="px-6 py-4 text-center text-sm text-gray-600">{stat.totalEvaluations}</td>
                      <td className="px-6 py-4 text-center text-sm text-gray-600">{stat.completedEvaluations}</td>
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

        {/* Cut Summaries */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xs tracking-widest uppercase text-gray-600">Resúmenes de corte</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Corte</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Profesor</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Asignatura</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Resumen</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {cutSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                      No hay resúmenes de corte disponibles
                    </td>
                  </tr>
                ) : (
                  cutSummaries.slice(0, 5).map((summary) => (
                    <tr key={summary.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {summary.cut?.cutNumber || summary.cutId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {summary.subject?.name || summary.subjectId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={summary.summary}>
                        {summary.summary}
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
        </div>

        {/* Subject Summaries */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xs tracking-widest uppercase text-gray-600">Resúmenes de asignatura</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Asignatura</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Profesor</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Resumen Final</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {subjectSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">
                      No hay resúmenes de asignatura disponibles
                    </td>
                  </tr>
                ) : (
                  subjectSummaries.slice(0, 5).map((summary) => (
                    <tr key={summary.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {summary.subject?.name || summary.subjectId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {summary.professor?.fullName || summary.professorId.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={summary.finalSummary}>
                        {summary.finalSummary}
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
        </div>

        {/* Export Actions - AL FINAL */}
        <div className="flex justify-center gap-4 mt-4 mb-4">
          <button
            disabled={exporting}
            className="bg-[#030568] hover:bg-[#030568]/80 disabled:opacity-50 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            onClick={exportPDF}
          >
            {exporting ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
            )}
            {exporting ? 'Generando...' : 'Exportar a PDF'}
          </button>
          <button
            disabled={exporting}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-700 border border-gray-300 font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            onClick={exportExcel}
          >
            {exporting ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            )}
            {exporting ? 'Generando...' : 'Exportar a Excel'}
          </button>
        </div>
      </div>
    </div>
  );
}
