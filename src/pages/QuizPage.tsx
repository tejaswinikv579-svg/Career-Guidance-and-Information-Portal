import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw, CheckCircle2, Info } from 'lucide-react';
import { dataService } from '../services/dataService';
import { saveQuizResultToCloud } from '../services/firebaseSyncService';
import { useAuth } from '../context/AuthContext';
import type { QuizRecommendation } from '../types/models';
import { InlineNotice } from '../components/FeedbackStates';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function QuizPage() {
  const { user, isCloudUser } = useAuth();
  const questions = useMemo(() => dataService.getQuizQuestions(), []);
  const options = useMemo(() => dataService.getQuizOptions(), []);
  const careers = useMemo(() => dataService.getCareers(), []);
  const courses = useMemo(() => dataService.getCourses(), []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<QuizRecommendation[] | null>(null);
  const [savedToAccount, setSavedToAccount] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex];
  const currentOptions = useMemo(
    () => (currentQuestion ? options.filter((o) => o.questionId === currentQuestion.id) : []),
    [currentQuestion, options]
  );

  const answeredCount = Object.keys(answers).length;
  const progressPercent = questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const selectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    setValidationError(null);
  };

  const computeAndFinish = () => {
    if (answeredCount < questions.length) {
      setValidationError('Please select an answer for every question before viewing your results.');
      return;
    }

    const scoreMap = new Map<string, number>();
    const reasonMap = new Map<string, string[]>();

    careers.forEach((c) => {
      scoreMap.set(c.id, 0);
      reasonMap.set(c.id, []);
    });

    Object.entries(answers).forEach(([, optionId]) => {
      const selected = options.find((o) => o.id === optionId);
      if (!selected) return;

      Object.entries(selected.careerWeights).forEach(([careerId, weight]) => {
        if (!scoreMap.has(careerId)) return;
        scoreMap.set(careerId, (scoreMap.get(careerId) ?? 0) + weight);
        const reasons = reasonMap.get(careerId) ?? [];
        if (weight >= 3 && !reasons.includes(selected.reasonFragment)) {
          reasons.push(selected.reasonFragment);
          reasonMap.set(careerId, reasons);
        }
      });
    });

    const ranked = careers
      .map((career) => ({ career, score: scoreMap.get(career.id) ?? 0 }))
      .sort((a, b) => b.score - a.score);

    const maxScore = Math.max(ranked[0]?.score ?? 1, 1);

    const top3: QuizRecommendation[] = ranked.slice(0, 3).map(({ career, score }) => {
      const reasons = (reasonMap.get(career.id) ?? []).slice(0, 3);
      const explanation =
        reasons.length > 0
          ? `Suggested because your answers show that ${reasons.join(', ')}. These preferences align closely with day-to-day responsibilities in ${career.title}.`
          : `Suggested as a balanced match based on your combined preferences across problem-solving, preferred subjects, and work environment.`;

      const matchPercent = Math.min(98, Math.max(42, Math.round((score / maxScore) * 94)));

      return {
        careerId: career.id,
        careerTitle: career.title,
        category: career.category,
        score,
        matchPercent,
        explanation,
        recommendedSkills: career.technicalSkills.slice(0, 4),
        recommendedCourseIds: career.recommendedCourseIds.slice(0, 3),
      };
    });

    setResults(top3);

    if (user && user.role === 'student') {
      const saved = dataService.saveQuizResult({
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        takenAt: new Date().toISOString(),
        answers,
        topCareers: top3,
      });
      setSavedToAccount(true);
      if (isCloudUser) {
        saveQuizResultToCloud(saved).catch((err) => {
          console.error('Failed to sync quiz result to Firestore:', err);
        });
      }
    } else {
      setSavedToAccount(false);
    }
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    if (!answers[currentQuestion.id]) {
      setValidationError('Please select one option to continue.');
      return;
    }
    setValidationError(null);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      computeAndFinish();
    }
  };

  const handleBack = () => {
    setValidationError(null);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIndex(0);
    setResults(null);
    setSavedToAccount(false);
    setValidationError(null);
  };

  if (results) {
    return (
      <>
        <section className="cgp-page-header">
          <div className="container">
            <span className="cgp-kicker">Assessment Results</span>
            <h1 className="cgp-page-title">Your top 3 suggested career paths</h1>
            <p className="cgp-section-lead">
              Based on your responses to all {questions.length} questions, here are the three tracks that best reflect
              your current interests and working preferences.
            </p>
          </div>
        </section>

        <section className="cgp-section pt-4">
          <div className="container">
            <InlineNotice variant="info" className="mb-4">
              <strong>Important Note:</strong> These results are general self-reflection suggestions designed to help
              you explore options — they are <strong>not a scientific prediction</strong> of your future career. Always
              combine them with hands-on projects, coursework, and mentor advice.
            </InlineNotice>

            {savedToAccount && (
              <InlineNotice variant="success" className="mb-4">
                Saved to your student profile! You can revisit this attempt anytime under{' '}
                <Link to="/profile" className="fw-semibold text-decoration-underline">
                  My Profile
                </Link>
                .
              </InlineNotice>
            )}

            <div className="row g-4 mb-4">
              {results.map((rec, idx) => {
                const recCourses = courses.filter((c) => rec.recommendedCourseIds.includes(c.id));
                return (
                  <div key={rec.careerId} className="col-12 col-lg-4">
                    <article className="cgp-card">
                      <div className="cgp-meta justify-content-between mb-2">
                        <span className="cgp-meta-accent">Rank {idx + 1} · {rec.category}</span>
                        <span className="font-mono-data fw-semibold text-primary">
                          {rec.matchPercent}% alignment
                        </span>
                      </div>
                      <h2 className="h4 fw-bold mb-2">{rec.careerTitle}</h2>
                      <p className="small text-secondary mb-3">{rec.explanation}</p>

                      <div className="cgp-progress-track mb-3" aria-hidden="true">
                        <div
                          className="cgp-progress-fill"
                          style={{ width: '100%', transform: `scaleX(${rec.matchPercent / 100})` }}
                        />
                      </div>

                      <div className="mb-3">
                        <div className="small fw-semibold mb-1">Recommended skills</div>
                        <p className="small text-secondary mb-0">{rec.recommendedSkills.join(', ')}</p>
                      </div>

                      {recCourses.length > 0 && (
                        <div className="mb-3">
                          <div className="small fw-semibold mb-1">Suggested courses</div>
                          <ul className="list-unstyled d-flex flex-column gap-1 mb-0">
                            {recCourses.map((c) => (
                              <li key={c.id}>
                                <Link to={`/courses/${c.id}`} className="small fw-medium">
                                  {c.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <Link to={`/careers/${rec.careerId}`} className="btn-cgp-primary w-100 mt-auto">
                        <span>Explore {rec.careerTitle}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </article>
                  </div>
                );
              })}
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn-cgp-secondary" onClick={handleRestart}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>Retake Quiz</span>
              </button>
              <Link to="/careers" className="btn-cgp-ghost">
                Browse all careers
              </Link>
              <Link to="/skills" className="btn-cgp-ghost">
                Open Skill Hub
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Career Assessment Quiz</span>
          <h1 className="cgp-page-title">Discover career tracks aligned with your interests</h1>
          <p className="cgp-section-lead">
            Answer {questions.length} quick multiple-choice questions on your favorite subjects, projects, and working
            style. Results provide general suggestions to guide your exploration.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container" style={{ maxWidth: 820 }}>
          {/* Progress header */}
          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center small mb-2">
              <span className="fw-semibold tabular-nums">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="text-secondary tabular-nums">{progressPercent}% complete</span>
            </div>
            <div className="cgp-progress-track" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
              <div
                className="cgp-progress-fill"
                style={{ width: '100%', transform: `scaleX(${progressPercent / 100})` }}
              />
            </div>
          </div>

          {currentQuestion && (
            <div className="cgp-card p-4 mb-4">
              <div className="cgp-meta mb-2">
                <span className="cgp-meta-accent">{currentQuestion.theme}</span>
              </div>
              <h2 className="h4 fw-bold mb-4">{currentQuestion.prompt}</h2>

              <div className="d-flex flex-column gap-3 mb-3">
                {currentOptions.map((opt, idx) => {
                  const selected = answers[currentQuestion.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`cgp-quiz-option ${selected ? 'selected' : ''}`}
                      onClick={() => selectOption(currentQuestion.id, opt.id)}
                      aria-pressed={selected}
                    >
                      <span className="cgp-quiz-letter">{OPTION_LETTERS[idx] ?? idx + 1}</span>
                      <span className="flex-grow-1">{opt.text}</span>
                      {selected && <CheckCircle2 size={20} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              {validationError && (
                <InlineNotice variant="danger" className="mb-3">
                  {validationError}
                </InlineNotice>
              )}

              <div className="d-flex justify-content-between align-items-center gap-2 pt-3 border-top">
                <button
                  type="button"
                  className="btn-cgp-secondary"
                  onClick={handleBack}
                  disabled={currentIndex === 0}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Previous</span>
                </button>

                <button type="button" className="btn-cgp-primary" onClick={handleNext}>
                  <span>{currentIndex === questions.length - 1 ? 'View Results' : 'Next Question'}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <p className="small text-secondary d-flex align-items-start gap-2 mb-0">
            <Info size={16} className="flex-shrink-0 mt-1" aria-hidden="true" />
            <span>
              This quiz produces general career suggestions based on self-reported preferences. It is not a scientific
              assessment or a guarantee of future career outcomes.
            </span>
          </p>
        </div>
      </section>
    </>
  );
}
