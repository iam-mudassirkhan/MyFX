import { useSyncExternalStore } from 'react'
import { allLessonIds, demoQuiz } from '../data/academyCourse'

interface Progress {
  completed: string[]
  lastScore: number | null
  creditAwarded: boolean
}

const key = 'foxnance.academy.demo.v1'
const empty: Progress = { completed: [], lastScore: null, creditAwarded: false }
const validIds = new Set(allLessonIds)
const listeners = new Set<() => void>()

function read(): Progress {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return empty
    const value = JSON.parse(raw) as Partial<Progress> | null
    if (!value || !Array.isArray(value.completed)) return empty
    const completed = [...new Set(value.completed.filter((id) => validIds.has(id)))]
    const lastScore = typeof value.lastScore === 'number' && Number.isInteger(value.lastScore) && value.lastScore >= 0 && value.lastScore <= demoQuiz.questions.length ? value.lastScore : null
    return { completed, lastScore, creditAwarded: value.creditAwarded === true }
  } catch {
    return empty
  }
}

let progress = typeof window === 'undefined' ? empty : read()

function notify() {
  for (const listener of listeners) listener()
}

function onStorage(event: StorageEvent) {
  if (event.key === key || event.key === null) {
    progress = read()
    notify()
  }
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) window.removeEventListener('storage', onStorage)
  }
}

function save(next: Progress) {
  progress = next
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    // Progress remains available for the current session when storage is disabled.
  }
  notify()
}

export function completeLesson(id: string) {
  if (validIds.has(id) && !progress.completed.includes(id)) {
    save({ ...progress, completed: [...progress.completed, id] })
  }
}

export function saveDemoScore(score: number) {
  if (progress.completed.length !== allLessonIds.length || !Number.isInteger(score) || score < 0 || score > demoQuiz.questions.length) return
  save({ ...progress, lastScore: score, creditAwarded: progress.creditAwarded || score >= demoQuiz.passMarks })
}

export function useAcademyProgress() {
  return useSyncExternalStore(subscribe, () => progress, () => empty)
}
