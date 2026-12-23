import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { LockKeyhole, Award } from 'lucide-react'
import { allLessonIds, demoQuiz } from '../data/academyCourse'
import { saveDemoScore, useAcademyProgress } from '../hooks/useAcademyProgress'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { CourseStatus } from '../components/academy/CourseStatus'
import { AcademyAccountPanel } from '../components/academy/AcademyAccountPanel'
import { academyPath } from '../routing'
import type { OpenPreview } from '../data/homepage'
import '../styles/academy-course.css'

export function AcademyQuizPage({ onOpenAccount, open }: {
  onOpenAccount: (trigger: HTMLButtonElement) => void
  open: OpenPreview
}) {
  const progress = useAcademyProgress()
  const unlocked = progress.completed.length === allLessonIds.length
  const [taking, setTaking] = useState(false)
  const focusResult = useRef(false)
  const resultHeading = useCallback((node: HTMLHeadingElement | null) => {
    if (node && focusResult.current) {
      node.focus()
      focusResult.current = false
    }
  }, [])

  useEffect(() => {
    const title = document.title
    document.title = 'Final quiz | Foxnance Academy'
    return () => { document.title = title }
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!unlocked) return
    const data = new FormData(event.currentTarget)
    if (demoQuiz.questions.some((_, index) => data.get(`question-${index}`) === null)) return
    const score = demoQuiz.questions.reduce((total, question, index) => total + Number(data.get(`question-${index}`) === String(question.answer)), 0)
    focusResult.current = true
    saveDemoScore(score)
    setTaking(false)
  }

  const passed = progress.lastScore !== null && progress.lastScore >= demoQuiz.passMarks
  return (
    <div className="fx-wrap academy-course-page academy-quiz-page">
      <nav className="basics-breadcrumb" aria-label="Breadcrumb">
        <SiteLink href={academyPath}>Academy</SiteLink><span aria-hidden="true">/</span><span aria-current="page">Final quiz</span>
      </nav>
      <header className="course-page-heading">
        <div className="course-kicker">Foxnance Academy · Demo assessment</div>
        <h1>Final quiz</h1>
        <p>Check your understanding of the six Academy chapters.</p>
      </header>
      {!unlocked ? (
        <>
          <GlassPanel className="course-quiz-panel">
            <div className="course-kicker"><LockKeyhole size={18} aria-hidden="true" /> Quiz locked</div>
            <h2>Complete the course to unlock the quiz</h2>
            <p>Mark all {allLessonIds.length} lessons complete to access the demo questions.</p>
          </GlassPanel>
          <CourseStatus />
        </>
      ) : taking ? (
        <GlassPanel className="course-quiz-panel">
          <h2>Demo questions</h2>
          <p>Choose one answer per question. Pass with {demoQuiz.passMarks} of {demoQuiz.questions.length} marks.</p>
          <form className="course-quiz-form" onSubmit={submit}>
            {demoQuiz.questions.map((question, index) => (
              <fieldset key={question.question}>
                <legend>{index + 1}. {question.question}</legend>
                {question.options.map((option, optionIndex) => (
                  <label key={option}>
                    <input type="radio" name={`question-${index}`} value={optionIndex} required />
                    <span>{option}</span>
                  </label>
                ))}
              </fieldset>
            ))}
            <button type="submit" className="fx-button fx-primary">Submit demo quiz</button>
          </form>
        </GlassPanel>
      ) : progress.lastScore !== null ? (
        <GlassPanel className="course-quiz-panel">
          <div className="course-kicker"><Award size={18} aria-hidden="true" /> Demo result</div>
          <h2 ref={resultHeading} tabIndex={-1}>{passed ? 'Quiz passed' : 'Keep practising'}</h2>
          <p className="course-score">{progress.lastScore} / {demoQuiz.questions.length} marks · {Math.round(progress.lastScore / demoQuiz.questions.length * 100)}%</p>
          <p>{passed ? `Demo credit earned: ${demoQuiz.credit} credits. This is a preview reward with no cash value.` : `You need ${demoQuiz.passMarks} marks to earn the demo credit. You can review the lessons and try again.`}</p>
          {progress.creditAwarded && !passed && <p className="course-credit">Previously earned demo credit · {demoQuiz.credit} credits</p>}
          <button className="fx-button fx-primary" type="button" onClick={() => setTaking(true)}>Retry demo quiz</button>
        </GlassPanel>
      ) : (
        <GlassPanel className="course-quiz-panel">
          <div className="course-kicker"><Award size={18} aria-hidden="true" /> Quiz unlocked</div>
          <h2>Ready for the demo quiz?</h2>
          <p>{demoQuiz.questions.length} questions · {demoQuiz.passMarks} marks to pass · {demoQuiz.credit} demo credits on passing.</p>
          <p className="course-note">This is a local demonstration. Credits have no cash value.</p>
          <button className="fx-button fx-primary" type="button" onClick={() => setTaking(true)}>Start demo quiz</button>
        </GlassPanel>
      )}
      <AcademyAccountPanel onOpenAccount={onOpenAccount} open={open} />
      <SiteLink className="course-back" href={academyPath}>Back to Academy</SiteLink>
    </div>
  )
}
