'use client';

import { useEffect, useState } from 'react';
import { Loader2, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { deleteExam, getExam, saveExam, type Exam } from '@/lib/api/certificates';

const LETTERS = 'ABCDEF';
const inputCls =
  'w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

/**
 * El instructor sube el examen copiando el texto del PDF (Ctrl+A, Ctrl+C) y
 * escribiendo la clave. El backend lo convierte en preguntas; la vista previa
 * de abajo es lo que verá el alumno, con la respuesta correcta marcada.
 *
 * ponytail: sin subida del PDF en sí. Leerlo en el servidor exige una librería
 * de PDF; copiar y pegar da el mismo texto.
 */
export function ExamEditor({ courseId }: { courseId: string }) {
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [text, setText] = useState('');
  const [answerKey, setAnswerKey] = useState('');
  const [passingScore, setPassingScore] = useState(14);
  const [maxAttempts, setMaxAttempts] = useState(3);

  useEffect(() => {
    getExam(courseId)
      .then(({ exam }) => {
        setExam(exam);
        if (exam) {
          setPassingScore(exam.passingScore);
          setMaxAttempts(exam.maxAttempts);
        }
      })
      .catch(() => toast.error('No se pudo cargar el examen'))
      .finally(() => setLoading(false));
  }, [courseId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await saveExam(courseId, { text, answerKey, passingScore, maxAttempts });
      setExam(saved);
      setText('');
      setAnswerKey('');
      toast.success(`Examen guardado: ${saved.questions.length} preguntas`);
    } catch (err) {
      toast.error((err as { message?: string })?.message || 'No se pudo guardar el examen');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('¿Quitar el examen? Los alumnos ya no podrán rendirlo.')) return;
    try {
      await deleteExam(courseId);
      setExam(null);
      toast.success('Examen eliminado');
    } catch {
      toast.error('No se pudo eliminar el examen');
    }
  };

  if (loading) {
    return <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin text-muted-foreground" />;
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {exam ? 'Reemplazar examen de certificación' : 'Subir examen de certificación'}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Abre el PDF del examen, selecciona todo (Ctrl+A), cópialo y pégalo aquí. Cada pregunta
            debe empezar con «1.», «2.»… y cada alternativa con «A.», «B.»… El alumno lo rinde al
            completar el 100% del curso y, si aprueba, recibe su certificado automáticamente.
          </p>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Texto del examen</span>
          <textarea
            required
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'1. ¿Cuál es el propósito central del pensamiento Lean?\nA. Eliminar desperdicios…\nB. …'}
            className={`${inputCls} font-mono text-xs`}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Clave de respuestas (una letra por pregunta)
            </span>
            <input
              required
              value={answerKey}
              onChange={(e) => setAnswerKey(e.target.value)}
              placeholder="ABCDE… o 1A 2B 3C…"
              className={`${inputCls} font-mono uppercase`}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Nota mínima (/20)</span>
            <input
              type="number"
              min={1}
              max={20}
              required
              value={passingScore}
              onChange={(e) => setPassingScore(Number(e.target.value))}
              className={`${inputCls} w-28`}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Intentos</span>
            <input
              type="number"
              min={1}
              max={10}
              required
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value))}
              className={`${inputCls} w-24`}
            />
          </label>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving} className="bg-navy font-semibold hover:bg-navy-800">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar examen
          </Button>
        </div>
      </form>

      {exam && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Examen actual</h3>
              <p className="text-xs text-muted-foreground">
                {exam.questions.length} preguntas · aprueba con {exam.passingScore}/20 ·{' '}
                {exam.maxAttempts} intentos
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleDelete} className="gap-1.5 text-destructive">
              <Trash2 className="h-4 w-4" />
              Quitar
            </Button>
          </div>

          <ol className="space-y-4">
            {exam.questions.map((q, i) => (
              <li key={i} className="text-sm">
                <p className="font-medium text-foreground">
                  {i + 1}. {q.text}
                </p>
                <ul className="mt-1.5 space-y-0.5 pl-4">
                  {q.options.map((option, j) => (
                    <li
                      key={j}
                      className={j === q.answer ? 'font-semibold text-success' : 'text-muted-foreground'}
                    >
                      {LETTERS[j]}. {option}
                      {j === q.answer && ' ✓'}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
