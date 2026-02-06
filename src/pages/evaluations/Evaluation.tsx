import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { apiClient } from "../../services/api";
import type { NextStepResponse } from "../../types";

interface ChatMessage {
  id: string;
  type: "question" | "answer" | "system";
  content: string;
  questionType?: "Base" | "Custom" | "Validation";
  timestamp: Date;
}

export default function Evaluation() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const studentId = searchParams.get("studentId");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [nextStep, setNextStep] = useState<NextStepResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [processingAI, setProcessingAI] = useState(false);

  const baseQuestionCount = chatHistory.filter((msg, index) => {
    if (msg.type === "question" && msg.questionType === "Base") {
      const hasAnswer = chatHistory
        .slice(index + 1)
        .some((m) => m.type === "answer");
      return hasAnswer;
    }
    return false;
  }).length;

  const customQuestionCount = chatHistory.filter((msg, index) => {
    if (msg.type === "question" && msg.questionType === "Custom") {
      const hasAnswer = chatHistory
        .slice(index + 1)
        .some((m) => m.type === "answer");
      return hasAnswer;
    }
    return false;
  }).length;

  const [baseScore, setBaseScore] = useState<number>(3);
  const [customAnswer, setCustomAnswer] = useState<string>("");
  const [textAnswer, setTextAnswer] = useState<string>("");
  const [questionOptions, setQuestionOptions] = useState<string[]>([]);

  useEffect(() => {
    setChatHistory([]);
    setNextStep(null);
    setBaseScore(3);
    setCustomAnswer("");
    setTextAnswer("");
    setProcessingAI(false);
    setSubmitting(false);
    setLoading(true);

    if (sessionId && studentId) {
      loadNextStep();
    }
  }, [sessionId, studentId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, nextStep]);

  const loadNextStep = async () => {
    if (!sessionId || !studentId) return;

    try {
      setLoading(true);
      setProcessingAI(false);

      const response = await apiClient.getNextStep(studentId, sessionId);
      setNextStep(response);

      let fullStatement = response.questionStatement || "";
      let questionTextOnly = "";
      let welcomeMessage = "";
      let parsedOptions: string[] = [];

      if (response.questionStatement && response.questionType && response.questionId) {
        const allParts = fullStatement.split("\n\n");

        if (allParts.length >= 2) {
          const firstPart = allParts[0].trim();

          if (firstPart.startsWith("Bienvenido")) {
            welcomeMessage = firstPart;
            const questionAndOptions = allParts.slice(1).join("\n\n");
            const questionParts = questionAndOptions.split("\n\n");
            if (questionParts.length >= 2) {
              questionTextOnly = questionParts[0].trim();
              const optionsText = questionParts[1].trim();
              parsedOptions = optionsText
                .split("\n")
                .map(opt => opt.trim())
                .filter(opt => opt.length > 0);
            } else {
              questionTextOnly = questionParts[0] || questionAndOptions;
            }
          } else {
            questionTextOnly = firstPart;
            if (allParts.length >= 2) {
              const optionsText = allParts[1].trim();
              parsedOptions = optionsText
                .split("\n")
                .map(opt => opt.trim())
                .filter(opt => opt.length > 0);
            }
          }
        } else {
          questionTextOnly = fullStatement;

          if (response.inputType === "score") {
            const parts = fullStatement.split("\n\n");
            if (parts.length >= 2) {
              questionTextOnly = parts[0].trim();
              const optionsText = parts[1].trim();
              parsedOptions = optionsText
                .split("\n")
                .map(opt => opt.trim())
                .filter(opt => opt.length > 0);
            }
          }
        }

        if (parsedOptions.length > 0) {
          if (parsedOptions.length <= 5) {
            setQuestionOptions(parsedOptions);
          } else {
            const limitedOptions = parsedOptions.slice(0, 5);
            parsedOptions = limitedOptions;
            setQuestionOptions(limitedOptions);
          }
        } else {
          setQuestionOptions([]);
        }
      } else {
        questionTextOnly = fullStatement;
        setQuestionOptions([]);
      }

      if (welcomeMessage) {
        setChatHistory((prevHistory) => {
          const welcomeExists = prevHistory.some(
            (msg) => msg.type === "system" && msg.content === welcomeMessage
          );

          if (!welcomeExists) {
            return [
              ...prevHistory,
              {
                id: `welcome-${Date.now()}`,
                type: "system" as const,
                content: welcomeMessage,
                timestamp: new Date(),
              },
            ];
          }
          return prevHistory;
        });
      }

      if (response.questionStatement) {
        setChatHistory((prevHistory) => {
          if (response.questionType && response.questionId) {
            const questionIdStr = response.questionId?.toString();
            const questionExists = prevHistory.some(
              (msg) =>
                (questionIdStr &&
                  msg.id === questionIdStr &&
                  msg.type === "question")
            );

            if (!questionExists) {
              let questionContent = questionTextOnly || response.questionStatement || "";

              if (questionContent && questionContent.includes("\n\n")) {
                questionContent = questionContent.split("\n\n")[0].trim();
              }

              if (response.questionType === "Base" && response.inputType === "score") {
                if (parsedOptions.length > 0) {
                  const optionsText = parsedOptions
                    .map((opt, idx) => `${idx + 1} -> ${opt}`)
                    .join("\n");
                  questionContent = `${questionContent}\n\n${optionsText}`;
                } else {
                  const parts = response.questionStatement?.split("\n\n") ?? [];
                  if (parts.length >= 2) {
                    const optionsText = parts[1].trim();
                    const options = optionsText
                      .split("\n")
                      .map(opt => opt.trim())
                      .filter(opt => opt.length > 0);

                    if (options.length > 0) {
                      const optionsFormatted = options
                        .map((opt, idx) => `${idx + 1} -> ${opt}`)
                        .join("\n");
                      questionContent = `${questionContent}\n\n${optionsFormatted}`;
                    }
                  }
                }
              }

              const newMessage: ChatMessage = {
                id: response.questionId?.toString() || Date.now().toString(),
                type: "question",
                content: questionContent || "",
                questionType:
                  response.questionType === "Base"
                    ? "Base"
                    : response.questionType === "Custom"
                    ? "Custom"
                    : undefined,
                timestamp: new Date(),
              };

              return [...prevHistory, newMessage];
            }
          } else if (!response.questionId && response.questionStatement) {
            const systemMessageExists = prevHistory.some(
              (msg) =>
                msg.type === "system" &&
                msg.content === response.questionStatement
            );

            if (!systemMessageExists) {
              const newMessage: ChatMessage = {
                id: `system-${Date.now()}`,
                type: "system",
                content: response.questionStatement,
                timestamp: new Date(),
              };

              return [...prevHistory, newMessage];
            }
          }

          return prevHistory;
        });
      }

      setBaseScore(3);
      setCustomAnswer("");
      setTextAnswer("");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al cargar siguiente paso";
      addMessageToChat({
        type: "system",
        content: `Error: ${errorMessage}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const addMessageToChat = (message: Omit<ChatMessage, "id" | "timestamp">) => {
    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      ...message,
      timestamp: new Date(),
    };
    setChatHistory((prev) => [...prev, newMessage]);
  };

  const handleAnswerBaseQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || !nextStep?.questionId) return;

    try {
      setSubmitting(true);
      setProcessingAI(false);

      if (nextStep.inputType === "text") {
        const answerToShow = textAnswer.trim() || "Sin sugerencias";
        addMessageToChat({
          type: "answer",
          content: answerToShow,
        });
      } else {
        let answerText = `Calificación: ${baseScore}/5`;
        if (questionOptions.length > 0 && baseScore >= 1 && baseScore <= questionOptions.length) {
          const selectedOption = questionOptions[baseScore - 1];
          answerText = `${baseScore}. ${selectedOption}`;
        }
        addMessageToChat({
          type: "answer",
          content: answerText,
        });
      }

      await apiClient.answerBaseQuestion({
        evaluationSessionId: sessionId,
        baseQuestionId: nextStep.questionId,
        score: nextStep.inputType === "text" ? null : baseScore,
        studentAnswer:
          nextStep.inputType === "text" ? textAnswer.trim() || "" : null,
      });

      if (nextStep.inputType === "score" && baseScore <= 2) {
        setProcessingAI(true);
        addMessageToChat({
          type: "system",
          content:
            "Analizando tu respuesta... La IA está generando una pregunta personalizada para profundizar.",
        });
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      await loadNextStep();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al responder pregunta";
      addMessageToChat({
        type: "system",
        content: `Error: ${errorMessage}`,
      });
    } finally {
      setSubmitting(false);
      setProcessingAI(false);
    }
  };

  const handleAnswerCustomQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || !nextStep?.questionId || !customAnswer.trim()) return;

    const answerToSubmit = customAnswer.trim();

    try {
      setSubmitting(true);
      setProcessingAI(true);

      addMessageToChat({
        type: "answer",
        content: answerToSubmit,
      });

      await apiClient.answerCustomQuestion({
        evaluationSessionId: sessionId,
        customQuestionId: nextStep.questionId,
        studentAnswer: answerToSubmit,
      });

      addMessageToChat({
        type: "system",
        content: "Analizando tu justificación con IA...",
      });
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setCustomAnswer("");

      await loadNextStep();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al responder pregunta";

      addMessageToChat({
        type: "question",
        questionType: "Validation",
        content: errorMessage,
      });

      setCustomAnswer("");
    } finally {
      setSubmitting(false);
      setProcessingAI(false);
    }
  };

  if (!sessionId || !studentId) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4 flex items-center justify-center">
        <div className="max-w-2xl w-full bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <div className="bg-red-900/20 border border-red-800 text-red-400 px-6 py-4 rounded-lg">
            <strong className="font-semibold">Error: </strong>
            <span>Sesión o estudiante no especificado</span>
          </div>
        </div>
      </div>
    );
  }

  if (loading && chatHistory.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-lg text-gray-600">Cargando evaluación...</p>
        </div>
      </div>
    );
  }

  if (nextStep?.status === "COMPLETED") {
    return (
      <div className="min-h-screen bg-white pt-20 px-4 flex items-center justify-center">
        <div className="max-w-2xl w-full bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <div className="bg-gradient-to-r from-[#030568] to-[#030568]/80 text-gray-900 p-6 flex justify-between items-center">
            <h1 className="text-xl font-display tracking-wide">EVALUACIÓN DEL DOCENTE</h1>
            <span className="bg-green-500 text-gray-900 text-xs px-3 py-1 rounded-full font-medium">
              Completada
            </span>
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-6 bg-white">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`mb-6 ${
                  msg.type === 'question' ? 'text-left' :
                  msg.type === 'answer' ? 'text-right' :
                  'text-center'
                }`}
              >
                {msg.questionType && (
                  <span className={`inline-block px-3 py-1 text-xs rounded-full mb-2 font-medium ${
                    msg.questionType === 'Base'
                      ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                      : msg.questionType === 'Custom'
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}>
                    {msg.questionType === "Base"
                      ? "Pregunta Base"
                      : msg.questionType === "Custom"
                      ? "Pregunta Personalizada"
                      : "Advertencia"}
                  </span>
                )}
                <div className={`inline-block max-w-[85%] p-4 rounded-lg ${
                  msg.type === 'question'
                    ? 'bg-white border border-gray-200 text-gray-900'
                    : msg.type === 'answer'
                    ? 'bg-[#030568] text-gray-900'
                    : 'bg-gray-800 text-gray-600'
                }`}>
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>
                <div className="text-xs text-gray-500 mt-2">
                  {msg.timestamp.toLocaleTimeString()}
                </div>
              </div>
            ))}
            <div className="text-center my-6">
              <div className="inline-block max-w-[85%] p-4 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400">
                ✅ Has completado todas las preguntas de la evaluación. ¡Gracias por tu tiempo!
              </div>
            </div>
          </div>

          <div className="p-6 bg-white border-t border-gray-200 text-center">
            <button
              onClick={() => navigate("/sessions")}
              className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-8 rounded-lg transition-colors"
            >
              Volver a Sesiones
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-8 flex items-center justify-center">
      <div className="w-full max-w-3xl h-[calc(100vh-8rem)] bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm flex flex-col">
        <div className="bg-gradient-to-r from-[#030568] to-[#030568]/80 text-gray-900 px-6 py-4 flex justify-between items-center border-b border-gray-200">
          <h1 className="text-lg font-display tracking-wide">EVALUACIÓN DEL DOCENTE</h1>
          <div className="flex items-center gap-3">
            <span className="bg-green-500 text-gray-900 text-xs px-3 py-1.5 rounded-full font-medium">
              En Progreso
            </span>
            {nextStep?.questionType && (
              <div className="bg-white/20 text-gray-900 text-xs px-3 py-1.5 rounded-full font-medium">
                {nextStep.questionType === "Base" ? (
                  <span>Pregunta #{baseQuestionCount + 1}</span>
                ) : (
                  <span>Personalizada #{customQuestionCount + 1}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-white">
          {chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`mb-6 flex ${msg.type === 'answer' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                msg.type === 'question'
                  ? 'bg-white border border-gray-200 text-gray-900'
                  : msg.type === 'answer'
                  ? 'bg-[#030568] text-gray-900 shadow-lg'
                  : 'bg-gray-800 text-gray-600'
              }`}>
                {msg.questionType && (
                  <div className="mb-2">
                    {msg.questionType === "Base" ? (
                      <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded border border-yellow-500/30 font-medium">
                        Pregunta Base
                      </span>
                    ) : (
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded border border-green-500/30 font-medium">
                        Pregunta Personalizada
                      </span>
                    )}
                  </div>
                )}
                <div className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                <div className={`text-[0.65rem] mt-2 ${msg.type === 'answer' ? 'text-gray-900/70' : 'text-gray-500'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}

          {nextStep && !nextStep.questionStatement && nextStep.questionType && (
            <div className="flex justify-center my-4">
              <div className="bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 text-sm p-4 rounded-lg max-w-[85%]">
                ⚠️ Pregunta recibida pero sin texto. Estado: {nextStep.status}, Tipo: {nextStep.questionType}
              </div>
            </div>
          )}

          {processingAI && (
            <div className="flex justify-center my-4">
              <div className="bg-gray-800 text-gray-600 text-sm p-4 rounded-lg max-w-[85%] flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-[#030568] border-t-transparent rounded-full animate-spin"></div>
                Procesando con IA...
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        <div className="p-6 bg-white border-t border-gray-200">
          {nextStep?.questionType === "Base" && (
            <form onSubmit={handleAnswerBaseQuestion} className="space-y-4">
              {nextStep.inputType === "text" ? (
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-600 uppercase tracking-wide">
                    Tu respuesta:
                  </label>
                  <textarea
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    placeholder="Escribe tu respuesta aquí (opcional)..."
                    rows={3}
                    disabled={submitting}
                    className="w-full p-4 text-sm bg-white text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:border-[#030568] transition-colors resize-none placeholder-gray-400"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-base font-medium text-gray-900 text-center">
                    {questionOptions.length > 0 ? 'Selecciona una opción:' : 'Califica del 1 al 5:'}
                  </div>
                  <div className="flex justify-center gap-3">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        className={`w-16 h-16 rounded-full text-lg font-bold transition-all ${
                          baseScore === score
                            ? 'bg-[#030568] text-gray-900 ring-4 ring-[#030568]/30 scale-110'
                            : 'bg-white border border-gray-200 text-gray-600 hover:border-[#030568]/50 hover:text-gray-900'
                        } ${submitting ? 'opacity-50' : ''}`}
                        onClick={() => setBaseScore(score)}
                        disabled={submitting}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                  {baseScore <= 2 && (
                    <p className="text-yellow-400 text-xs text-center bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                      ⚠️ Calificación baja: Se generará una pregunta personalizada para profundizar.
                    </p>
                  )}
                </div>
              )}
              <button
                type="submit"
                className={`w-full py-3.5 px-4 rounded-lg font-semibold transition-colors text-base ${
                  submitting || processingAI
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
                }`}
                disabled={submitting || processingAI}
              >
                {submitting ? "Enviando..." : "Enviar Respuesta"}
              </button>
            </form>
          )}

          {nextStep?.questionType === "Custom" && (
            <form onSubmit={handleAnswerCustomQuestion} className="space-y-4">
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-600 uppercase tracking-wide">
                  Tu justificación:
                </label>
                <textarea
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="Por favor, proporciona una justificación detallada..."
                  rows={4}
                  required
                  disabled={submitting}
                  className="w-full p-4 text-sm bg-white text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:border-[#030568] transition-colors resize-none placeholder-gray-400"
                />
                <small className="text-gray-500 text-xs block">
                  Proporciona una justificación clara y específica. Respuestas como "no sé" o "..." pueden generar preguntas adicionales.
                </small>
              </div>
              <button
                type="submit"
                className={`w-full py-3.5 px-4 rounded-lg font-semibold transition-colors text-base ${
                  submitting || processingAI || !customAnswer.trim()
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
                }`}
                disabled={submitting || processingAI || !customAnswer.trim()}
              >
                {submitting ? "Enviando..." : "Enviar Justificación"}
              </button>
            </form>
          )}

          {loading && !nextStep && (
            <div className="flex flex-col items-center py-8">
              <div className="w-10 h-10 border-4 border-[#030568] border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-gray-600 text-base">Cargando siguiente pregunta...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
