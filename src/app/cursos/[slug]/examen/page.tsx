'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Award, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { getCourse } from '@/lib/api/courses';
import { getExam, submitExam, type ExamResult, type ExamView } from '@/lib/api/certificates';
import type { Course } from '@/lib/types';

const LETTERS = 'ABCDEF';

export default function ExamenPage() {
  const { slug } = useParams<{ slug: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [view, setView] = useState<ExamView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ExamResult | null>(null);
  // Cambia la key del formulario para limpiarlo al reintentar.
  const [attemptKey, setAttemptKey] = useState(0);

  useEffect(() => {
    getCourse(slug)
      .then((c) => {
        setCourse(c);
        return getExam(c.id);
      })
      .then(setView)
      .catch((err) => setError(err?.message || 'No se pudo cargar el examen'));
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!course || !view?.exam) return;
    if (!window.confirm('¿Enviar tus respuestas? Esto consume un intento.')) return;

    const data = new FormData(e.currentTarget);
    const answers = view.exam.questions.map((_, i) => Number(data.get(`q${i}`)));

    setSubmitting(true);
    try {
      const res = await submitExam(course.id, answers);
      setResult(res);
      setView((v) => (v ? { ...v, attempts: (v.attempts ?? 0) + 1 } : v));
      window.scrollTo({ top: 0 });
    } catch (err) {
      toast.error((err as { message?: string })?.message || 'No se pudo enviar el examen');
    } finally {
      setSubmitting(false);
    }
  };

  const exam = view?.exam;
  const attemptsLeft = exam ? exam.maxAttempts - (view?.attempts ?? 0) : 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link
          href={`/cursos/${slug}/classroom`}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al aula
        </Link>

        <h1 className="mt-4 text-2xl font-black tracking-tight">Examen de certificación</h1>
        {course && <p className="mt-1 text-sm text-muted-foreground">{course.title}</p>}

        {error && (
          <p className="mt-8 rounded-xl border border-border bg-card p-5 text-sm">{error}</p>
        )}

        {!error && !view && <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin text-muted-foreground" />}

        {/* Resultado del último envío */}
        {result && (
          <section role="status" className="mt-6 rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-4xl font-black">
              {result.score}
              <span className="text-lg text-muted-foreground">/20</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.correct} de {result.total} respuestas correctas
            </p>
            {result.passed ? (
              <>
                <p className="mt-4 font-semibold text-success">¡Aprobaste! Tu certificado ya fue emitido.</p>
                <Link href="/dashboard/certificados">
                  <Button className="mt-4 gap-1.5 bg-brand font-semibold text-white hover:bg-brand-600">
                    <Award className="h-4 w-4" />
                    Ver mi certificado
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <p className="mt-4 font-semibold text-destructive">
                  No alcanzaste la nota mínima ({exam?.passingScore}/20).
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {result.attemptsLeft > 0
                    ? `Te quedan ${result.attemptsLeft} intento(s). Repasa el material antes de volver a rendirlo.`
                    : 'Agotaste tus intentos. Comunícate con el instructor.'}
                </p>
                {result.attemptsLeft > 0 && (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => {
                      setResult(null);
                      setAttemptKey((k) => k + 1);
                    }}
                  >
                    Intentar de nuevo
                  </Button>
                )}
              </>
            )}
          </section>
        )}

        {/* Ya aprobado en una visita anterior */}
        {!result && view?.passedAt && (
          <section className="mt-6 rounded-2xl border border-border bg-card p-6 text-center">
            <p className="font-semibold text-success">Ya aprobaste este examen con {view.score}/20.</p>
            <Link href="/dashboard/certificados">
              <Button className="mt-4 gap-1.5 bg-brand font-semibold text-white hover:bg-brand-600">
                <Award className="h-4 w-4" />
                Ver mi certificado
              </Button>
            </Link>
          </section>
        )}

        {!result && exam && !view?.passedAt && attemptsLeft <= 0 && (
          <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm">
            Agotaste tus {exam.maxAttempts} intentos (mejor nota: {view?.score ?? 0}/20). Comunícate
            con el instructor.
          </p>
        )}

        {!result && exam && !view?.passedAt && attemptsLeft > 0 && (
          <form key={attemptKey} onSubmit={handleSubmit} className="mt-6 space-y-6">
            <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
              {exam.questions.length} preguntas · marca una sola alternativa por pregunta · aprueba con{' '}
              <strong className="text-foreground">{exam.passingScore}/20</strong> · te quedan{' '}
              <strong className="text-foreground">{attemptsLeft}</strong> intento(s). Si apruebas,
              tu certificado se emite al instante.
            </p>

            {exam.questions.map((q, i) => (
              <fieldset key={i} className="rounded-2xl border border-border bg-card p-5">
                <legend className="float-left mb-3 w-full font-semibold leading-snug">
                  {i + 1}. {q.text}
                </legend>
                <div className="clear-both space-y-1">
                  {q.options.map((option, j) => (
                    <div key={j} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-secondary">
                      <input
                        type="radio"
                        id={`q${i}-${j}`}
                        name={`q${i}`}
                        value={j}
                        required
                        className="mt-1 h-4 w-4 shrink-0"
                      />
                      <label htmlFor={`q${i}-${j}`} className="flex-1 cursor-pointer text-sm">
                        <span className="font-semibold">{LETTERS[j]}.</span> {option}
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-brand px-6 font-semibold text-white hover:bg-brand-600"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar respuestas
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
