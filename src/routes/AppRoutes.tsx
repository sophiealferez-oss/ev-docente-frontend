import { Routes, Route } from 'react-router-dom';
import Dashboard from '../pages/Dashboard';
import Students from '../pages/academic/Students';
import Professors from '../pages/academic/Professors';
import Programs from '../pages/academic/Programs';
import ProgramTypes from '../pages/academic/ProgramTypes';
import Periods from '../pages/academic/Periods';
import Modules from '../pages/academic/Modules';
import Subjects from '../pages/academic/Subjects';
import Cuts from '../pages/academic/Cuts';
import Shifts from '../pages/settings/Shifts';
import StudentEnrollments from '../pages/assignments/StudentEnrollments';
import ProfessorSubjects from '../pages/assignments/ProfessorSubjects';
import ModuleSubjects from '../pages/assignments/ModuleSubjects';
import BaseQuestions from '../pages/settings/BaseQuestions';
import EvaluationSessions from '../pages/evaluations/EvaluationSessions';
import Evaluation from '../pages/evaluations/Evaluation';
import ShiftSchedules from '../pages/settings/ShiftSchedules';
import Reports from '../pages/reports/Reports';
import IndividualStudentReport from '../pages/reports/IndividualStudentReport';
import EvaluationResults from '../pages/evaluations/EvaluationResults';
import CutSummaries from '../pages/reports/CutSummaries';
import SubjectSummaries from '../pages/reports/SubjectSummaries';
import GenerateSubjectSummary from '../pages/reports/GenerateSubjectSummary';
import Rankings from '../pages/reports/Rankings';
import StudentShifts from '../pages/settings/StudentShifts';
import ScheduleSuggestions from '../pages/ai/ScheduleSuggestions';
import AICongratulations from '../pages/ai/Congratulations';
import SentimentAnalysis from '../pages/ai/SentimentAnalysis';
import NotFound from '../pages/NotFound';
import GestionHub from '../pages/hubs/GestionHub';
import EvaluacionesHub from '../pages/hubs/EvaluacionesHub';
import ReportesHub from '../pages/hubs/ReportesHub';
import IAHub from '../pages/hubs/IAHub';
import AjustesHub from '../pages/hubs/AjustesHub';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      {/* Hub pages */}
      <Route path="/gestion" element={<GestionHub />} />
      <Route path="/evaluaciones" element={<EvaluacionesHub />} />
      <Route path="/reportes" element={<ReportesHub />} />
      <Route path="/ia" element={<IAHub />} />
      <Route path="/ajustes" element={<AjustesHub />} />
      {/* Gestión */}
      <Route path="/professors" element={<Professors />} />
      <Route path="/students" element={<Students />} />
      <Route path="/programs" element={<Programs />} />
      <Route path="/program-types" element={<ProgramTypes />} />
      <Route path="/periods" element={<Periods />} />
      <Route path="/modules" element={<Modules />} />
      <Route path="/subjects" element={<Subjects />} />
      <Route path="/cuts" element={<Cuts />} />
      {/* Asignaciones */}
      <Route path="/student-enrollments" element={<StudentEnrollments />} />
      <Route path="/professor-subjects" element={<ProfessorSubjects />} />
      <Route path="/module-subjects" element={<ModuleSubjects />} />
      {/* Evaluaciones */}
      <Route path="/base-questions" element={<BaseQuestions />} />
      <Route path="/sessions" element={<EvaluationSessions />} />
      <Route path="/evaluation/:sessionId" element={<Evaluation />} />
      <Route path="/evaluation-results" element={<EvaluationResults />} />
      {/* Ajustes */}
      <Route path="/shifts" element={<Shifts />} />
      <Route path="/student-shifts" element={<StudentShifts />} />
      <Route path="/shift-schedules" element={<ShiftSchedules />} />
      {/* Reportes */}
      <Route path="/reports" element={<Reports />} />
      <Route path="/individual-student-report" element={<IndividualStudentReport />} />
      <Route path="/cut-summaries" element={<CutSummaries />} />
      <Route path="/subject-summaries" element={<SubjectSummaries />} />
      <Route path="/generate-subject-summary" element={<GenerateSubjectSummary />} />
      <Route path="/rankings" element={<Rankings />} />
      {/* IA */}
      <Route path="/schedule-suggestions" element={<ScheduleSuggestions />} />
      <Route path="/congratulations" element={<AICongratulations />} />
      <Route path="/sentiment-analysis" element={<SentimentAnalysis />} />
      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
