import { Routes, Route } from 'react-router-dom';
import Dashboard from '../pages/Dashboard';
import Students from '../pages/Students';
import Professors from '../pages/Professors';
import Programs from '../pages/Programs';
import ProgramTypes from '../pages/ProgramTypes';
import Periods from '../pages/Periods';
import Modules from '../pages/Modules';
import Subjects from '../pages/Subjects';
import Cuts from '../pages/Cuts';
import Shifts from '../pages/Shifts';
import StudentEnrollments from '../pages/StudentEnrollments';
import ProfessorSubjects from '../pages/ProfessorSubjects';
import ModuleSubjects from '../pages/ModuleSubjects';
import BaseQuestions from '../pages/BaseQuestions';
import EvaluationSessions from '../pages/EvaluationSessions';
import Evaluation from '../pages/Evaluation';
import ShiftSchedules from '../pages/ShiftSchedules';
import Reports from '../pages/Reports';
import EvaluationResults from '../pages/EvaluationResults';
import CutSummaries from '../pages/CutSummaries';
import SubjectSummaries from '../pages/SubjectSummaries';
import GenerateSubjectSummary from '../pages/GenerateSubjectSummary';
import StudentShifts from '../pages/StudentShifts';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/professors" element={<Professors />} />
      <Route path="/students" element={<Students />} />
      <Route path="/programs" element={<Programs />} />
      <Route path="/program-types" element={<ProgramTypes />} />
      <Route path="/periods" element={<Periods />} />
      <Route path="/modules" element={<Modules />} />
      <Route path="/subjects" element={<Subjects />} />
      <Route path="/cuts" element={<Cuts />} />
      <Route path="/shifts" element={<Shifts />} />
      <Route path="/student-shifts" element={<StudentShifts />} />
      <Route path="/student-enrollments" element={<StudentEnrollments />} />
      <Route path="/professor-subjects" element={<ProfessorSubjects />} />
      <Route path="/module-subjects" element={<ModuleSubjects />} />
      <Route path="/base-questions" element={<BaseQuestions />} />
      <Route path="/sessions" element={<EvaluationSessions />} />
      <Route path="/shift-schedules" element={<ShiftSchedules />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/evaluation-results" element={<EvaluationResults />} />
      <Route path="/cut-summaries" element={<CutSummaries />} />
      <Route path="/subject-summaries" element={<SubjectSummaries />} />
      <Route path="/generate-subject-summary" element={<GenerateSubjectSummary />} />
      <Route path="/evaluation/:sessionId" element={<Evaluation />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}