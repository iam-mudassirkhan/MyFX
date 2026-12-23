import { LockKeyhole, GraduationCap } from 'lucide-react'
import { allLessonIds, academyChapters, lessonPath, quizPath, demoQuiz } from '../../data/academyCourse'
import { useAcademyProgress } from '../../hooks/useAcademyProgress'
import { GlassPanel } from '../ui/GlassPanel'
import { SiteLink } from '../ui/SiteLink'

export function CourseStatus() {
  const progress = useAcademyProgress()
  const next = allLessonIds.find((id) => !progress.completed.includes(id))
  const [chapter, page] = next?.split('/') ?? []
  const unlocked = !next
  return (
    <GlassPanel className="academy-course-status">
      <div>
        <div className="course-kicker"><GraduationCap size={17} aria-hidden="true" /> Academy course</div>
        <h3>Your course progress</h3>
        <p>{progress.completed.length} of {allLessonIds.length} lessons completed · {academyChapters.length} chapters</p>
        <progress max={allLessonIds.length} value={progress.completed.length} aria-label="Course progress" />
        <p className="course-note">Progress and demo rewards are saved in this browser.</p>
      </div>
      <div className="course-actions">
        {next && <SiteLink className="fx-button fx-primary" href={lessonPath(chapter, Number(page))}>Continue learning</SiteLink>}
        <SiteLink className="fx-button fx-outline" href={quizPath}>
          {!unlocked && <LockKeyhole size={16} aria-hidden="true" />}{unlocked ? 'Start final quiz' : 'Quiz locked'}
        </SiteLink>
        {progress.creditAwarded && <p className="course-credit">Demo credit earned · {demoQuiz.credit} credits</p>}
      </div>
    </GlassPanel>
  )
}
