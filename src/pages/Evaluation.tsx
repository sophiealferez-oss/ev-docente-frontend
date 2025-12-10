import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { apiClient } from "../services/api";
import type { NextStepResponse } from "../types";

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

  // Calculate question counts from chat history (more reliable than separate state)
  // Count only questions that have been answered (have an answer message after them)
  const baseQuestionCount = chatHistory.filter((msg, index) => {
    if (msg.type === "question" && msg.questionType === "Base") {
      // Check if there's an answer after this question
      const hasAnswer = chatHistory
        .slice(index + 1)
        .some((m) => m.type === "answer");
      return hasAnswer;
    }
    return false;
  }).length;

  const customQuestionCount = chatHistory.filter((msg, index) => {
    if (msg.type === "question" && msg.questionType === "Custom") {
      // Check if there's an answer after this question
      const hasAnswer = chatHistory
        .slice(index + 1)
        .some((m) => m.type === "answer");
      return hasAnswer;
    }
    return false;
  }).length;

  // Form states
  const [baseScore, setBaseScore] = useState<number>(3);
  const [customAnswer, setCustomAnswer] = useState<string>("");
  const [textAnswer, setTextAnswer] = useState<string>("");
  const [questionOptions, setQuestionOptions] = useState<string[]>([]);

  // Reset chat history when sessionId changes (new evaluation)
  // IMPORTANT: Each evaluation is independent - no context is saved between evaluations
  useEffect(() => {
    // Clear all state when starting a new evaluation (new sessionId)
    // This ensures each evaluation starts fresh without any previous context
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
    // Scroll to bottom when new messages are added
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, nextStep]);

  const loadNextStep = async () => {
    if (!sessionId || !studentId) return;

    try {
      setLoading(true);
      setProcessingAI(false);

      const response = await apiClient.getNextStep(studentId, sessionId);
      setNextStep(response);

      // Parse the response statement
      let fullStatement = response.questionStatement || "";
      let questionTextOnly = "";
      let welcomeMessage = "";
      let parsedOptions: string[] = [];

      // PRIMERO: Parsear todo antes de agregar al chat
      if (response.questionStatement && response.questionType && response.questionId) {
        // Separar por doble salto de línea
        const allParts = fullStatement.split("\n\n");

        if (allParts.length >= 2) {
          // La primera parte puede ser bienvenida o pregunta
          const firstPart = allParts[0].trim();

          // Verificar si la primera parte es un mensaje de bienvenida
          if (firstPart.startsWith("Bienvenido")) {
            welcomeMessage = firstPart;

            // El resto contiene la pregunta y opciones
            const questionAndOptions = allParts.slice(1).join("\n\n");

            // Separar pregunta de opciones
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
            // No hay bienvenida, la primera parte es la pregunta
            questionTextOnly = firstPart;

            // La segunda parte son las opciones
            if (allParts.length >= 2) {
              const optionsText = allParts[1].trim();
              parsedOptions = optionsText
                .split("\n")
                .map(opt => opt.trim())
                .filter(opt => opt.length > 0);
            }
          }
        } else {
          // Solo hay una parte, puede ser pregunta sola o pregunta con opciones en una línea
          questionTextOnly = fullStatement;

          // Si es pregunta de score, intentar parsear opciones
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

        // Actualizar el estado con las opciones parseadas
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

        console.log('Final parsed - Question:', questionTextOnly, 'Options:', parsedOptions.length);
      } else {
        // No hay questionType o questionId
        questionTextOnly = fullStatement;
        setQuestionOptions([]);
      }

      // Agregar el mensaje de bienvenida al chat si existe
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

      // Add message to chat history if it's new (check current state, not stale closure)
      // Handle different types of messages: questions and system messages (like welcome message)
      if (response.questionStatement) {
        setChatHistory((prevHistory) => {
          // For regular questions with IDs
          if (response.questionType && response.questionId) {
            const questionIdStr = response.questionId?.toString();
            const questionExists = prevHistory.some(
              (msg) =>
                (questionIdStr &&
                  msg.id === questionIdStr &&
                  msg.type === "question")
            );

            if (!questionExists) {
              // Usar questionTextOnly si está disponible, sino usar el statement completo pero sin opciones
              let questionContent = questionTextOnly || response.questionStatement || "";

              // Si questionContent incluye opciones (tiene \n\n), tomar solo la primera parte
              if (questionContent && questionContent.includes("\n\n")) {
                questionContent = questionContent.split("\n\n")[0].trim();
              }

              // Para preguntas base con opciones, incluir las opciones numeradas en el contenido
              // SIEMPRE usar parsedOptions que ya se parseó arriba
              if (response.questionType === "Base" && response.inputType === "score") {
                // Si tenemos opciones parseadas, usarlas
                if (parsedOptions.length > 0) {
                  const optionsText = parsedOptions
                    .map((opt, idx) => `${idx + 1} -> ${opt}`)
                    .join("\n");
                  questionContent = `${questionContent}\n\n${optionsText}`;
                  console.log('Adding base question with', parsedOptions.length, 'options');
                } else {
                  // Fallback: intentar parsear del statement directamente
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
                      console.log('Fallback: Parsed options from statement:', options.length);
                    }
                  }
                }
              }

              const newMessage: ChatMessage = {
                id: response.questionId?.toString() || Date.now().toString(), // Use questionId as unique identifier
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
          }
          // For system messages (like welcome message) that don't have a questionId
          else if (!response.questionId && response.questionStatement) {
            // Check if this system message already exists by content
            const systemMessageExists = prevHistory.some(
              (msg) =>
                msg.type === "system" &&
                msg.content === response.questionStatement
            );

            if (!systemMessageExists) {
              const newMessage: ChatMessage = {
                id: `system-${Date.now()}`, // Use a unique ID for system messages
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

      // Reset form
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

      // Add answer to chat (permitir respuestas vacías para preguntas de sugerencias)
      if (nextStep.inputType === "text") {
        const answerToShow = textAnswer.trim() || "Sin sugerencias";
        addMessageToChat({
          type: "answer",
          content: answerToShow,
        });
      } else {
        // Show the selected option text instead of just the number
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

      // Submit answer (permitir respuestas vacías para preguntas de sugerencias)
      await apiClient.answerBaseQuestion({
        evaluationSessionId: sessionId,
        baseQuestionId: nextStep.questionId,
        score: nextStep.inputType === "text" ? null : baseScore,
        studentAnswer:
          nextStep.inputType === "text" ? textAnswer.trim() || "" : null,
      });

      // Show AI processing message if score is low (threshold is <= 2 in backend)
      if (nextStep.inputType === "score" && baseScore <= 2) {
        setProcessingAI(true);
        addMessageToChat({
          type: "system",
          content:
            "Analizando tu respuesta... La IA está generando una pregunta personalizada para profundizar.",
        });
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      // Load next step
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

    // Save the answer value before submitting
    const answerToSubmit = customAnswer.trim();

    try {
      setSubmitting(true);
      setProcessingAI(true);

      // Add answer to chat
      addMessageToChat({
        type: "answer",
        content: answerToSubmit,
      });

      // Submit answer
      await apiClient.answerCustomQuestion({
        evaluationSessionId: sessionId,
        customQuestionId: nextStep.questionId,
        studentAnswer: answerToSubmit,
      });

      // Show AI processing message
      addMessageToChat({
        type: "system",
        content: "Analizando tu justificación con IA...",
      });
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Clear the answer field
      setCustomAnswer("");

      // Load next step
      await loadNextStep();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al responder pregunta";

      // Show the AI validation message with same style as questions but different badge
      addMessageToChat({
        type: "question",
        questionType: "Validation",
        content: errorMessage,
      });

      // Clear the answer field so student can try again
      setCustomAnswer("");

      // Don't advance to next step - keep the same question visible
    } finally {
      setSubmitting(false);
      setProcessingAI(false);
    }
  };

  if (!sessionId || !studentId) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 max-w-4xl mx-auto">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">Sesión o estudiante no especificado</span>
        </div>
      </div>
    );
  }

  if (loading && chatHistory.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-lg text-gray-600">Cargando evaluación...</p>
        </div>
      </div>
    );
  }

  // Evaluation completed
  if (nextStep?.status === "COMPLETED") {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 max-w-4xl mx-auto w-full max-w-md">
        <div className="bg-gray-800 text-white rounded-t-lg p-4 flex justify-between items-center">
          <h1 className="text-lg font-semibold">Evaluación del Docente</h1>
          <span className="bg-green-600 text-white text-xs px-2 py-1 rounded-full">Completada</span>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-4 bg-gray-50">
          {chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`mb-4 ${msg.type === 'question' ? 'text-left' :
                         msg.type === 'answer' ? 'text-right' :
                         'text-center'}`}
            >
              {msg.questionType && (
                <span className={`inline-block px-2 py-1 text-xs rounded-full mb-1 ${
                  msg.questionType === 'Base'
                    ? 'bg-yellow-100 text-yellow-800'
                    : msg.questionType === 'Custom'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {msg.questionType === "Base"
                    ? "Pregunta Base"
                    : msg.questionType === "Custom"
                    ? "Pregunta Personalizada"
                    : "Advertencia"}
                </span>
              )}
              <div className={`inline-block max-w-[80%] p-3 rounded-lg ${
                msg.type === 'question'
                  ? 'bg-blue-600 text-white rounded-tl-none'
                  : msg.type === 'answer'
                  ? 'bg-green-600 text-white rounded-tr-none'
                  : 'bg-gray-600 text-white'
              }`}>
                {msg.content}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {msg.timestamp.toLocaleTimeString()}
              </div>
            </div>
          ))}
          <div className="text-center my-4">
            <div className="inline-block max-w-[80%] p-3 rounded-lg bg-gray-600 text-white">
              ✅ Has completado todas las preguntas de la evaluación. ¡Gracias por tu tiempo!
            </div>
          </div>
        </div>
        <div className="p-4 bg-gray-100 rounded-b-lg text-center">
          <button
            onClick={() => navigate("/sessions")}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
          >
            Volver a Sesiones
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 p-2">
      <div className="w-full max-w-2xl h-[calc(100vh-2rem)] max-h-[800px] bg-white rounded-lg shadow-lg overflow-hidden flex flex-col">
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center border-b">
          <h1 className="text-lg font-semibold">Evaluación del Docente</h1>
          <div className="flex items-center gap-3">
            <span className="bg-green-500 text-white text-xs px-3 py-1 rounded-full">En Progreso</span>
            {nextStep?.questionType && (
              <div className="bg-blue-700 text-white text-xs px-3 py-1 rounded-full">
                {nextStep.questionType === "Base" ? (
                  <span>Pregunta #{baseQuestionCount + 1}</span>
                ) : (
                  <span>Personalizada #{customQuestionCount + 1}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          {chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`mb-4 flex ${msg.type === 'answer' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                msg.type === 'question'
                  ? 'bg-white border border-gray-200 rounded-tl-none shadow-sm'
                  : msg.type === 'answer'
                  ? 'bg-blue-500 text-white rounded-tr-none shadow-md'
                  : 'bg-gray-200 text-gray-700 rounded-lg'
              }`}>
                {msg.questionType && (
                  <div className="text-[0.7rem] font-semibold mb-1">
                    {msg.questionType === "Base"
                      ? <span className="text-blue-800 bg-blue-100 px-2 py-1 rounded">Pregunta Base</span>
                      : <span className="text-green-800 bg-green-100 px-2 py-1 rounded">Pregunta Personalizada</span>}
                  </div>
                )}
                <div className="text-base">{msg.content}</div>
                <div className={`text-[0.7rem] mt-2 ${msg.type === 'answer' ? 'text-blue-200' : 'text-gray-500'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}

          {nextStep && !nextStep.questionStatement && nextStep.questionType && (
            <div className="flex justify-center my-3">
              <div className="bg-yellow-100 text-yellow-800 text-base p-3 rounded-lg max-w-[85%]">
                ⚠️ Pregunta recibida pero sin texto. Estado: {nextStep.status}, Tipo: {nextStep.questionType}
              </div>
            </div>
          )}

          {processingAI && (
            <div className="flex justify-center my-3">
              <div className="bg-gray-200 text-gray-700 text-base p-3 rounded-lg max-w-[85%] flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></div>
                Procesando con IA...
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-gray-200">
          {nextStep?.questionType === "Base" && (
            <form onSubmit={handleAnswerBaseQuestion} className="space-y-4">
              {nextStep.inputType === "text" ? (
                <div className="space-y-3">
                  <label className="block text-base font-medium text-gray-700">Tu respuesta:</label>
                  <textarea
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    placeholder="Escribe tu respuesta aquí (opcional)..."
                    rows={3}
                    disabled={submitting}
                    className="w-full p-3 text-base bg-gray-100 text-gray-800 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-lg font-medium text-gray-700 text-center">
                    {questionOptions.length > 0 ? 'Selecciona una opción:' : 'Califica del 1 al 5:'}
                  </div>
                  <div className="flex justify-center gap-3">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        className={`w-14 h-14 rounded-full text-lg font-bold ${
                          baseScore === score
                            ? 'bg-blue-600 text-white ring-4 ring-blue-300'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        } ${submitting ? 'opacity-50' : ''}`}
                        onClick={() => setBaseScore(score)}
                        disabled={submitting}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                  {baseScore <= 2 && (
                    <p className="text-yellow-600 text-sm italic text-center">
                      ⚠️ Calificación baja: Se generará una pregunta personalizada para profundizar.
                    </p>
                  )}
                </div>
              )}
              <button
                type="submit"
                className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors text-lg ${
                  submitting || processingAI
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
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
                <label className="block text-base font-medium text-gray-700">Tu justificación:</label>
                <textarea
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="Por favor, proporciona una justificación detallada..."
                  rows={4}
                  required
                  disabled={submitting}
                  className="w-full p-3 text-base bg-gray-100 text-gray-800 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
                <small className="text-gray-500 text-sm block">
                  Proporciona una justificación clara y específica. Respuestas como "no sé" o "..." pueden generar preguntas adicionales.
                </small>
              </div>
              <button
                type="submit"
                className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors text-lg ${
                  submitting || processingAI || !customAnswer.trim()
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
                disabled={submitting || processingAI || !customAnswer.trim()}
              >
                {submitting ? "Enviando..." : "Enviar Justificación"}
              </button>
            </form>
          )}

          {loading && !nextStep && (
            <div className="flex flex-col items-center py-6">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
              <p className="text-gray-600 text-lg">Cargando siguiente pregunta...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
