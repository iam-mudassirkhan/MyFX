import { ArrowLeft, ArrowRight, Check, ChevronDown, LockKeyhole } from 'lucide-react'
import { academyChapters, allLessonIds, lessonId, lessonPath, quizPath } from '../data/academyCourse'
import { completeLesson, useAcademyProgress } from '../hooks/useAcademyProgress'
import { GlassPanel } from '../components/ui/GlassPanel'
import { SiteLink } from '../components/ui/SiteLink'
import { academyPath } from '../routing'
import { useEffect, useState } from 'react'
import '../styles/academy-course.css'

export function AcademyLessonPage({ chapterId, page }: { chapterId: string; page: number }) {
  const progress = useAcademyProgress()
  const [guideOpen, setGuideOpen] = useState(false)
  const chapter = academyChapters.find((item) => item.id === chapterId)
  const lesson = chapter?.pages[page - 1]
  const id = lessonId(chapterId, page)
  const index = allLessonIds.indexOf(id)
  const previous = allLessonIds[index - 1]
  const remaining = allLessonIds.filter((item) => item !== id && !progress.completed.includes(item))
  const next = remaining.find((item) => allLessonIds.indexOf(item) > index) ?? remaining[0]

  useEffect(() => {
    if (!lesson) return
    const title = document.title
    document.title = `${lesson.title} | Foxnance Academy`
    return () => { document.title = title }
  }, [lesson])

  if (!chapter || !lesson || index < 0) return null
  const target = next ? `/academy/${next}` : quizPath
  return (
    <div className="fx-wrap academy-course-page">
      <nav className="basics-breadcrumb" aria-label="Breadcrumb">
        <SiteLink href={academyPath}>Academy</SiteLink><span aria-hidden="true">/</span>
        <span aria-current="page">{chapter.title}</span>
      </nav>
      <header className="course-page-heading">
        <div className="course-kicker">Foxnance Academy · Chapter {academyChapters.indexOf(chapter) + 1}</div>
        <h1>{chapter.title}</h1>
        <p>Lesson {page} of {chapter.pages.length} · Educational content, not investment advice.</p>
      </header>
      <div className="course-layout">
        <nav className="course-index" aria-label="Course lessons">
          <h2>Course guide</h2>
          <button type="button" className="course-index-toggle" aria-expanded={guideOpen} aria-controls="course-index-list" onClick={() => setGuideOpen(!guideOpen)}>
            <span>Course guide · {chapter.title}</span><ChevronDown size={18} aria-hidden="true" />
          </button>
          <div id="course-index-list" className={'course-index-list' + (guideOpen ? ' is-open' : '')}>
          {academyChapters.map((item) => (
            <div key={item.id} className="course-index-chapter">
              <strong>{item.title}</strong>
              {item.pages.map((part, number) => {
                const itemId = lessonId(item.id, number + 1)
                return <SiteLink key={itemId} href={lessonPath(item.id, number + 1)} aria-current={itemId === id ? 'page' : undefined}>
                  <span>{number + 1}. {part.title}</span>
                  {progress.completed.includes(itemId) && <Check size={15} aria-label="Completed" />}
                </SiteLink>
              })}
            </div>
          ))}
          <SiteLink className="course-quiz-link" href={quizPath}>
            {progress.completed.length < allLessonIds.length && <LockKeyhole size={15} aria-hidden="true" />} Final quiz
          </SiteLink>
          </div>
        </nav>
        <article className="course-lesson">
          <GlassPanel className="course-lesson-content">
            <div className="course-kicker">Lesson {index + 1} of {allLessonIds.length}</div>
            <h2>{lesson.title}</h2>
            <p>{lesson.explanation}</p>
            <p>{lesson.detail}</p>
            <h3>Key points</h3>
            <ul>{lesson.points.map((point) => <li key={point}>{point}</li>)}</ul>
            <aside className="basics-example"><strong>Illustrative example</strong><p>{lesson.example}</p></aside>
          </GlassPanel>
          <div className="course-lesson-actions">
            {previous && <SiteLink className="fx-button fx-outline" href={'/academy/' + previous}><ArrowLeft size={16} aria-hidden="true" /> Previous</SiteLink>}
            <SiteLink className="fx-button fx-primary" href={target} onClick={() => completeLesson(id)}>
              {next ? 'Complete & continue' : 'Complete & open quiz'} <ArrowRight size={16} aria-hidden="true" />
            </SiteLink>
          </div>
          <p className="course-note">{progress.completed.length} of {allLessonIds.length} lessons completed in this browser.</p>
          <SiteLink className="course-back" href={academyPath}>Back to Academy</SiteLink>
        </article>
      </div>
    </div>
  )
}
