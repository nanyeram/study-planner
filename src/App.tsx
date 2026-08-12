import './App.css'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { assignPlanRows } from './planLayout'
import { loadPlannerData, savePlannerData } from './plannerStorage'

type PlanType = 'concept' | 'lecture' | 'problem' | 'review' | 'assignment' | 'other'
type Subject = { id: string; name: string; color: string; examDate: string }
type StudyPlan = { id: string; subjectId: string; type: PlanType; title: string; startDate: string; endDate: string; completed: boolean }
type TimelineSettings = { startDate: string; endDate: string; examName?: string }
type InlinePlanCreation = { subjectId: string; startDate: string; endDate: string; type: PlanType; title: string }
type InlinePlanEdit = { planId: string; type: PlanType; title: string }
type SubjectInteraction = { subjectId: string; subjectName: string; pointerId: number; originX: number; originY: number; pointerX: number; pointerY: number; cellLeft: number; cellTop: number; cellWidth: number; cellHeight: number; moved: boolean; deleteReady: boolean }
type PendingSubjectDeletion = { subjectId: string; subjectName: string; planCount: number; hasExam: boolean }
type PlanInteraction = {
  planId: string
  mode: 'move' | 'resize-start' | 'resize-end'
  pointerId: number
  originX: number
  originY: number
  originalStartDate: string
  originalEndDate: string
  previewStartDate: string
  previewEndDate: string
  moved: boolean
  deleteReady: boolean
  pointerX: number
  pointerY: number
}

const initialSubjects: Subject[] = [
  { id: 'data-structures', name: '자료구조', color: '#4f7b67', examDate: '2026-08-18' },
  { id: 'logic-circuits', name: '논리회로', color: '#786b9b', examDate: '2026-08-19' },
  { id: 'linear-algebra', name: '선형대수', color: '#b16f4c', examDate: '2026-08-17' },
]

const initialPlans: StudyPlan[] = [
  { id: 'p1', subjectId: 'data-structures', type: 'concept', title: '개념 Ch5', startDate: '2026-08-10', endDate: '2026-08-12', completed: false },
  { id: 'p2', subjectId: 'data-structures', type: 'lecture', title: '강의 Ch5', startDate: '2026-08-10', endDate: '2026-08-10', completed: true },
  { id: 'p3', subjectId: 'data-structures', type: 'problem', title: '문제 Ch5', startDate: '2026-08-13', endDate: '2026-08-15', completed: false },
  { id: 'p4', subjectId: 'logic-circuits', type: 'concept', title: '개념 Ch4', startDate: '2026-08-11', endDate: '2026-08-14', completed: false },
  { id: 'p5', subjectId: 'logic-circuits', type: 'problem', title: '기출문제', startDate: '2026-08-12', endDate: '2026-08-12', completed: false },
  { id: 'p6', subjectId: 'logic-circuits', type: 'review', title: '오답 복습', startDate: '2026-08-15', endDate: '2026-08-17', completed: false },
  { id: 'p7', subjectId: 'linear-algebra', type: 'lecture', title: '강의 7', startDate: '2026-08-10', endDate: '2026-08-10', completed: true },
  { id: 'p8', subjectId: 'linear-algebra', type: 'lecture', title: '강의 8', startDate: '2026-08-11', endDate: '2026-08-11', completed: false },
  { id: 'p9', subjectId: 'linear-algebra', type: 'assignment', title: '과제 풀이', startDate: '2026-08-12', endDate: '2026-08-14', completed: false },
  { id: 'p10', subjectId: 'linear-algebra', type: 'review', title: '전체 복습', startDate: '2026-08-15', endDate: '2026-08-16', completed: false },
]

const typeInfo: Record<PlanType, { icon: string; label: string }> = {
  concept: { icon: '▤', label: '개념' }, lecture: { icon: '▶', label: '강의' }, problem: { icon: '✎', label: '문제' },
  review: { icon: '↻', label: '복습' }, assignment: { icon: '✓', label: '과제' }, other: { icon: '•', label: '기타' },
}
const planTypes = Object.keys(typeInfo) as PlanType[]
const subjectColors = ['#4f7b67', '#786b9b', '#b16f4c', '#477a8a', '#a05e70', '#817547']
const DAY_WIDTH = 120
const PLAN_HEIGHT = 34
const PLAN_ROW_GAP = 10
const PLAN_TOP = 13
const PLAN_ROW_PITCH = PLAN_HEIGHT + PLAN_ROW_GAP
const initialSettings: TimelineSettings = { startDate: '2026-08-10', endDate: '2026-08-19', examName: '중간고사' }
const toDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const addDays = (date: string, amount: number) => {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day + amount))
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`
}
const formatPeriodDate = (date: string) => date.replaceAll('-', '.')
const TODAY = toDateKey(new Date())
const buildDates = ({ startDate, endDate }: TimelineSettings) => {
  const result = []
  const cursor = new Date(`${startDate}T00:00:00`)
  const last = new Date(`${endDate}T00:00:00`)
  while (cursor <= last) {
    result.push({ key: toDateKey(cursor), day: cursor.getDate(), month: cursor.getMonth() + 1, weekday: new Intl.DateTimeFormat('ko-KR', { weekday: 'short' }).format(cursor) })
    cursor.setDate(cursor.getDate() + 1)
  }
  return result
}
const planDisplayTitle = (plan: StudyPlan) => {
  const label = typeInfo[plan.type].label
  const detail = plan.title
    .replace(new RegExp(`^${label}\\s*`), '')
    .replace(new RegExp(`\\s*${label}$`), '')
    .trim()
  return `${label} · ${detail || plan.title}`
}

function Modal({ title, description, className = '', onClose, children }: { title: string; description?: string; className?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className={`modal ${className}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header><div><h3 id="modal-title">{title}</h3>{description && <p>{description}</p>}</div><button type="button" onClick={onClose} aria-label="닫기">×</button></header>
      {children}
    </section>
  </div>
}

function App() {
  const timelineScrollRef = useRef<HTMLDivElement>(null)
  const timelineCardRef = useRef<HTMLElement>(null)
  const examNameInputRef = useRef<HTMLInputElement>(null)
  const periodStartInputRef = useRef<HTMLInputElement>(null)
  const inlinePlanInputRef = useRef<HTMLInputElement>(null)
  const inlineTypeTriggerRef = useRef<HTMLButtonElement>(null)
  const inlineTypeOptionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const inlineSubjectInputRef = useRef<HTMLInputElement>(null)
  const cancelExamNameEditRef = useRef(false)
  const cancelPeriodEditRef = useRef(false)
  const [bootstrapData] = useState(() => loadPlannerData({ subjects: initialSubjects, plans: initialPlans, settings: initialSettings }))
  const [subjects, setSubjects] = useState(bootstrapData.subjects)
  const [plans, setPlans] = useState(bootstrapData.plans)
  const [timelineSettings, setTimelineSettings] = useState(bootstrapData.settings ?? initialSettings)
  const [periodDraft, setPeriodDraft] = useState(timelineSettings)
  const [modal, setModal] = useState<'subject' | null>(null)
  const [subjectName, setSubjectName] = useState('')
  const [subjectExamDate, setSubjectExamDate] = useState('2026-08-19')
  const [formError, setFormError] = useState('')
  const [isEditingExamName, setIsEditingExamName] = useState(false)
  const [examNameDraft, setExamNameDraft] = useState('')
  const [isEditingPeriod, setIsEditingPeriod] = useState(false)
  const [planInteraction, setPlanInteraction] = useState<PlanInteraction | null>(null)
  const [subjectInteraction, setSubjectInteraction] = useState<SubjectInteraction | null>(null)
  const [inlineSubjectEdit, setInlineSubjectEdit] = useState<{ subjectId: string; name: string } | null>(null)
  const [pendingSubjectDeletion, setPendingSubjectDeletion] = useState<PendingSubjectDeletion | null>(null)
  const [inlinePlanCreation, setInlinePlanCreation] = useState<InlinePlanCreation | null>(null)
  const [inlinePlanEdit, setInlinePlanEdit] = useState<InlinePlanEdit | null>(null)
  const [isInlineTypeMenuOpen, setIsInlineTypeMenuOpen] = useState(false)
  const [inlineTypeHighlight, setInlineTypeHighlight] = useState(0)
  const [creationHover, setCreationHover] = useState<{ subjectId: string; dateIndex: number } | null>(null)
  const suppressPlanClickRef = useRef(false)
  const suppressNextTrackClickRef = useRef(false)
  const suppressSubjectDoubleClickRef = useRef(false)
  const dates = useMemo(() => buildDates(timelineSettings), [timelineSettings])
  const dateIndex = (date: string) => dates.findIndex((item) => item.key === date)
  const todayIndex = dateIndex(TODAY)
  const examName = timelineSettings.examName?.trim() || initialSettings.examName || '중간고사'
  const activeInlineDraft = inlinePlanEdit ?? inlinePlanCreation
  const inlineTypeChoices = activeInlineDraft ? planTypes.filter((type) => type !== activeInlineDraft.type) : planTypes

  useLayoutEffect(() => {
    if (!timelineScrollRef.current) return
    timelineScrollRef.current.scrollLeft = todayIndex >= 0 ? Math.max(0, todayIndex - 2) * DAY_WIDTH : 0
  }, [todayIndex, timelineSettings.startDate, timelineSettings.endDate])

  useLayoutEffect(() => {
    if (!isEditingExamName || !examNameInputRef.current) return
    examNameInputRef.current.focus()
    examNameInputRef.current.select()
  }, [isEditingExamName])

  useLayoutEffect(() => {
    if (!isEditingPeriod || !periodStartInputRef.current) return
    periodStartInputRef.current.focus()
  }, [isEditingPeriod])

  useLayoutEffect(() => {
    if (!activeInlineDraft || !inlinePlanInputRef.current) return
    inlinePlanInputRef.current.focus()
  }, [activeInlineDraft])

  useLayoutEffect(() => {
    if (!isInlineTypeMenuOpen) return
    inlineTypeOptionRefs.current[inlineTypeHighlight]?.focus()
  }, [isInlineTypeMenuOpen, inlineTypeHighlight])

  useLayoutEffect(() => {
    if (!inlineSubjectEdit || !inlineSubjectInputRef.current) return
    inlineSubjectInputRef.current.focus()
    inlineSubjectInputRef.current.select()
  }, [inlineSubjectEdit])

  useEffect(() => {
    savePlannerData({ subjects, plans, settings: timelineSettings })
  }, [subjects, plans, timelineSettings])

  useEffect(() => {
    if (!pendingSubjectDeletion) return
    const cancelOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setPendingSubjectDeletion(null) }
    window.addEventListener('keydown', cancelOnEscape)
    return () => window.removeEventListener('keydown', cancelOnEscape)
  }, [pendingSubjectDeletion])

  useEffect(() => {
    if (!planInteraction) return

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerId !== planInteraction.pointerId) return
      const dayDelta = Math.round((event.clientX - planInteraction.originX) / DAY_WIDTH)
      const timelineBounds = timelineCardRef.current?.getBoundingClientRect()
      const deleteThreshold = 28
      const deleteReady = Boolean(planInteraction.mode === 'move' && timelineBounds && (
        event.clientX < timelineBounds.left - deleteThreshold || event.clientX > timelineBounds.right + deleteThreshold ||
        event.clientY < timelineBounds.top - deleteThreshold || event.clientY > timelineBounds.bottom + deleteThreshold
      ))
      let previewStartDate = planInteraction.originalStartDate
      let previewEndDate = planInteraction.originalEndDate
      if (planInteraction.mode === 'move') {
        previewStartDate = addDays(planInteraction.originalStartDate, dayDelta)
        previewEndDate = addDays(planInteraction.originalEndDate, dayDelta)
      } else if (planInteraction.mode === 'resize-start') {
        previewStartDate = addDays(planInteraction.originalStartDate, dayDelta)
        if (previewStartDate > planInteraction.originalEndDate) previewStartDate = planInteraction.originalEndDate
      } else {
        previewEndDate = addDays(planInteraction.originalEndDate, dayDelta)
        if (previewEndDate < planInteraction.originalStartDate) previewEndDate = planInteraction.originalStartDate
      }
      setPlanInteraction((current) => current ? {
        ...current,
        previewStartDate,
        previewEndDate,
        moved: current.moved || Math.max(Math.abs(event.clientX - current.originX), Math.abs(event.clientY - current.originY)) >= 3,
        deleteReady,
        pointerX: event.clientX,
        pointerY: event.clientY,
      } : null)
    }
    const finishInteraction = (event: PointerEvent) => {
      if (event.pointerId !== planInteraction.pointerId) return
      const timelineBounds = timelineCardRef.current?.getBoundingClientRect()
      const deleteThreshold = 28
      const droppedOutside = Boolean(planInteraction.mode === 'move' && timelineBounds && (
        event.clientX < timelineBounds.left - deleteThreshold || event.clientX > timelineBounds.right + deleteThreshold ||
        event.clientY < timelineBounds.top - deleteThreshold || event.clientY > timelineBounds.bottom + deleteThreshold
      ))
      if (planInteraction.moved) {
        suppressPlanClickRef.current = true
        suppressNextTrackClickRef.current = true
        if (droppedOutside) {
          setPlans((current) => current.filter((plan) => plan.id !== planInteraction.planId))
        } else {
          setPlans((current) => current.map((plan) => plan.id === planInteraction.planId ? {
            ...plan,
            startDate: planInteraction.previewStartDate,
            endDate: planInteraction.previewEndDate,
          } : plan))
        }
        window.setTimeout(() => { suppressPlanClickRef.current = false }, 0)
      }
      setPlanInteraction(null)
    }
    const cancelInteraction = (event: PointerEvent) => {
      if (event.pointerId === planInteraction.pointerId) setPlanInteraction(null)
    }
    document.body.classList.add('is-adjusting-plan')
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', finishInteraction)
    window.addEventListener('pointercancel', cancelInteraction)
    return () => {
      document.body.classList.remove('is-adjusting-plan')
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', finishInteraction)
      window.removeEventListener('pointercancel', cancelInteraction)
    }
  }, [planInteraction])

  useEffect(() => {
    if (!subjectInteraction) return
    const isOutsideTimeline = (clientX: number, clientY: number) => {
      const bounds = timelineCardRef.current?.getBoundingClientRect()
      const threshold = 28
      return Boolean(bounds && (clientX < bounds.left - threshold || clientX > bounds.right + threshold || clientY < bounds.top - threshold || clientY > bounds.bottom + threshold))
    }
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerId !== subjectInteraction.pointerId) return
      const moved = subjectInteraction.moved || Math.hypot(event.clientX - subjectInteraction.originX, event.clientY - subjectInteraction.originY) >= 4
      setSubjectInteraction((current) => current ? { ...current, moved, deleteReady: moved && isOutsideTimeline(event.clientX, event.clientY), pointerX: event.clientX, pointerY: event.clientY } : null)
    }
    const finishInteraction = (event: PointerEvent) => {
      if (event.pointerId !== subjectInteraction.pointerId) return
      if (subjectInteraction.moved) {
        suppressSubjectDoubleClickRef.current = true
        if (isOutsideTimeline(event.clientX, event.clientY)) {
          const subject = subjects.find((item) => item.id === subjectInteraction.subjectId)
          if (subject) {
            const planCount = plans.filter((plan) => plan.subjectId === subject.id).length
            setPendingSubjectDeletion({ subjectId: subject.id, subjectName: subject.name, planCount, hasExam: Boolean(subject.examDate) })
          }
        }
        window.setTimeout(() => { suppressSubjectDoubleClickRef.current = false }, 0)
      }
      setSubjectInteraction(null)
    }
    const cancelInteraction = (event: PointerEvent) => { if (event.pointerId === subjectInteraction.pointerId) setSubjectInteraction(null) }
    document.body.classList.add('is-adjusting-subject')
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', finishInteraction)
    window.addEventListener('pointercancel', cancelInteraction)
    return () => {
      document.body.classList.remove('is-adjusting-subject')
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', finishInteraction)
      window.removeEventListener('pointercancel', cancelInteraction)
    }
  }, [subjectInteraction, subjects, plans])

  const closeModal = () => { setModal(null); setFormError('') }
  const openNewSubject = () => {
    setSubjectName('')
    setSubjectExamDate(timelineSettings.endDate)
    setFormError('')
    setModal('subject')
  }
  const saveSubject = (event: FormEvent) => {
    event.preventDefault()
    const name = subjectName.trim()
    if (!name) { setFormError('과목 이름을 입력해 주세요.'); return }
    if (subjects.some((subject) => subject.name === name)) { setFormError('이미 같은 이름의 과목이 있습니다.'); return }
    const subject: Subject = { id: crypto.randomUUID(), name, examDate: subjectExamDate, color: subjectColors[subjects.length % subjectColors.length] }
    setSubjects((current) => [...current, subject])
    setSubjectName('')
    closeModal()
  }
  const removeSubject = (subjectId: string) => {
    setSubjects((current) => current.filter((item) => item.id !== subjectId))
    setPlans((current) => current.filter((plan) => plan.subjectId !== subjectId))
    setPendingSubjectDeletion(null)
  }
  const startSubjectEdit = (subject: Subject) => {
    if (suppressSubjectDoubleClickRef.current || subjectInteraction?.moved) return
    setInlineSubjectEdit({ subjectId: subject.id, name: subject.name })
  }
  const saveSubjectInline = () => {
    if (!inlineSubjectEdit) return
    const name = inlineSubjectEdit.name.trim()
    if (name && !subjects.some((subject) => subject.name === name && subject.id !== inlineSubjectEdit.subjectId)) setSubjects((current) => current.map((subject) => subject.id === inlineSubjectEdit.subjectId ? { ...subject, name } : subject))
    setInlineSubjectEdit(null)
  }
  const beginSubjectInteraction = (event: ReactPointerEvent<HTMLDivElement>, subject: Subject) => {
    if (event.button !== 0 || planInteraction || inlineSubjectEdit?.subjectId === subject.id) return
    event.stopPropagation()
    setPendingSubjectDeletion(null)
    const cellBounds = event.currentTarget.getBoundingClientRect()
    setSubjectInteraction({ subjectId: subject.id, subjectName: subject.name, pointerId: event.pointerId, originX: event.clientX, originY: event.clientY, pointerX: event.clientX, pointerY: event.clientY, cellLeft: cellBounds.left, cellTop: cellBounds.top, cellWidth: cellBounds.width, cellHeight: cellBounds.height, moved: false, deleteReady: false })
  }
  const togglePlan = (planId: string) => {
    setPlans((current) => current.map((plan) => plan.id === planId ? { ...plan, completed: !plan.completed } : plan))
  }
  const trackDateIndex = (track: HTMLDivElement, clientX: number) => Math.max(0, Math.min(dates.length - 1, Math.floor((clientX - track.getBoundingClientRect().left) / DAY_WIDTH)))
  const isPlanControl = (target: EventTarget) => target instanceof Element && Boolean(target.closest('.study-plan, .inline-plan-editor'))
  const handleTrackPointerMove = (event: ReactPointerEvent<HTMLDivElement>, subjectId: string) => {
    if (planInteraction || isPlanControl(event.target)) { setCreationHover(null); return }
    setCreationHover({ subjectId, dateIndex: trackDateIndex(event.currentTarget, event.clientX) })
  }
  const handleTrackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPlanControl(event.target)) suppressNextTrackClickRef.current = false
  }
  const handleTrackClick = (event: ReactMouseEvent<HTMLDivElement>, subjectId: string) => {
    if (suppressNextTrackClickRef.current) {
      suppressNextTrackClickRef.current = false
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (planInteraction || isPlanControl(event.target)) return
    const index = trackDateIndex(event.currentTarget, event.clientX)
    setInlinePlanEdit(null)
    setIsInlineTypeMenuOpen(false)
    setInlinePlanCreation({ subjectId, startDate: dates[index].key, endDate: dates[Math.min(index + 1, dates.length - 1)].key, type: 'concept', title: '' })
  }
  const createInlinePlan = () => {
    if (!inlinePlanCreation) return
    const title = inlinePlanCreation.title.trim()
    if (title) setPlans((current) => [...current, {
      id: crypto.randomUUID(),
      subjectId: inlinePlanCreation.subjectId,
      type: inlinePlanCreation.type,
      title,
      startDate: inlinePlanCreation.startDate,
      endDate: inlinePlanCreation.endDate,
      completed: false,
    }])
    setInlinePlanCreation(null)
    setIsInlineTypeMenuOpen(false)
    setCreationHover(null)
  }
  const cancelInlinePlan = () => {
    setInlinePlanCreation(null)
    setIsInlineTypeMenuOpen(false)
    setCreationHover(null)
  }
  const startInlinePlanEdit = (plan: StudyPlan) => {
    setInlinePlanCreation(null)
    setInlinePlanEdit({ planId: plan.id, type: plan.type, title: plan.title })
    setIsInlineTypeMenuOpen(false)
    setCreationHover(null)
  }
  const saveInlinePlanEdit = () => {
    if (!inlinePlanEdit) return
    const title = inlinePlanEdit.title.trim()
    if (title) setPlans((current) => current.map((plan) => plan.id === inlinePlanEdit.planId ? { ...plan, type: inlinePlanEdit.type, title } : plan))
    setInlinePlanEdit(null)
    setIsInlineTypeMenuOpen(false)
  }
  const cancelInlinePlanEdit = () => {
    setInlinePlanEdit(null)
    setIsInlineTypeMenuOpen(false)
  }
  const openInlineTypeMenu = () => {
    if (!activeInlineDraft) return
    setInlineTypeHighlight(0)
    setIsInlineTypeMenuOpen(true)
  }
  const selectInlineType = (type: PlanType) => {
    if (inlinePlanEdit) setInlinePlanEdit({ ...inlinePlanEdit, type })
    else if (inlinePlanCreation) setInlinePlanCreation({ ...inlinePlanCreation, type })
    else return
    setIsInlineTypeMenuOpen(false)
    requestAnimationFrame(() => inlinePlanInputRef.current?.focus())
  }
  const handleInlineTypeMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      event.stopPropagation()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setInlineTypeHighlight((current) => (current + direction + inlineTypeChoices.length) % inlineTypeChoices.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      selectInlineType(inlineTypeChoices[inlineTypeHighlight])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setIsInlineTypeMenuOpen(false)
      requestAnimationFrame(() => inlineTypeTriggerRef.current?.focus())
    }
  }
  const beginPlanInteraction = (event: ReactPointerEvent, plan: StudyPlan, mode: PlanInteraction['mode']) => {
    if (event.button !== 0 || planInteraction) return
    event.preventDefault()
    event.stopPropagation()
    setPlanInteraction({
      planId: plan.id,
      mode,
      pointerId: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      originalStartDate: plan.startDate,
      originalEndDate: plan.endDate,
      previewStartDate: plan.startDate,
      previewEndDate: plan.endDate,
      moved: false,
      deleteReady: false,
      pointerX: event.clientX,
      pointerY: event.clientY,
    })
  }
  const renderInlineEditor = ({ draft, style, ariaLabel, onTitleChange, onCommit, onCancel, saveOnBlur }: {
    draft: { type: PlanType; title: string }
    style: CSSProperties
    ariaLabel: string
    onTitleChange: (title: string) => void
    onCommit: () => void
    onCancel: () => void
    saveOnBlur: boolean
  }) => <div className="inline-plan-editor" style={style} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()} onBlur={(event) => {
    if (event.currentTarget.contains(event.relatedTarget)) return
    if (saveOnBlur && draft.title.trim()) onCommit()
    else onCancel()
  }} onKeyDown={(event) => {
    if (event.key === 'Escape') { event.preventDefault(); onCancel() }
  }}>
    <div className="inline-type-picker" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsInlineTypeMenuOpen(false)
    }}>
      <button ref={inlineTypeTriggerRef} className={`inline-type-trigger ${isInlineTypeMenuOpen ? 'open' : ''}`} type="button" aria-label="계획 종류" aria-haspopup="listbox" aria-expanded={isInlineTypeMenuOpen} onClick={() => {
        if (isInlineTypeMenuOpen) setIsInlineTypeMenuOpen(false)
        else openInlineTypeMenu()
      }} onKeyDown={(event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); event.stopPropagation(); openInlineTypeMenu() }
        if (event.key === 'Escape' && isInlineTypeMenuOpen) { event.preventDefault(); event.stopPropagation(); setIsInlineTypeMenuOpen(false) }
      }}><span>{typeInfo[draft.type].label}</span><svg className={`inline-type-chevron ${isInlineTypeMenuOpen ? 'open' : ''}`} aria-hidden="true" viewBox="0 0 12 12"><path d="m2.25 4.25 3.75 3.5 3.75-3.5" /></svg></button>
      {isInlineTypeMenuOpen && <div className="inline-type-menu" role="listbox" aria-label="계획 종류 선택" onKeyDown={handleInlineTypeMenuKeyDown}>
        {inlineTypeChoices.map((type, index) => <button ref={(element) => { inlineTypeOptionRefs.current[index] = element }} className="inline-type-option" type="button" role="option" aria-selected="false" key={type} onMouseEnter={() => setInlineTypeHighlight(index)} onClick={() => selectInlineType(type)}>{typeInfo[type].label}</button>)}
      </div>}
    </div>
    <span className="inline-plan-divider" aria-hidden="true" />
    <input ref={inlinePlanInputRef} value={draft.title} aria-label={ariaLabel} placeholder="계획 입력..." onChange={(event) => onTitleChange(event.target.value)} onKeyDown={(event) => {
      if (event.key === 'Enter') { event.preventDefault(); onCommit() }
    }} />
  </div>
  const startPeriodEdit = () => {
    cancelPeriodEditRef.current = false
    setPeriodDraft(timelineSettings)
    setIsEditingPeriod(true)
  }
  const savePeriodEdit = () => {
    if (cancelPeriodEditRef.current) {
      cancelPeriodEditRef.current = false
      setIsEditingPeriod(false)
      return
    }
    if (periodDraft.startDate && periodDraft.endDate && periodDraft.startDate <= periodDraft.endDate) {
      setTimelineSettings((current) => ({ ...current, startDate: periodDraft.startDate, endDate: periodDraft.endDate }))
    } else {
      setPeriodDraft(timelineSettings)
    }
    setIsEditingPeriod(false)
  }
  const cancelPeriodEdit = () => {
    cancelPeriodEditRef.current = true
    setPeriodDraft(timelineSettings)
    setIsEditingPeriod(false)
  }
  const handlePeriodBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    savePeriodEdit()
  }
  const startExamNameEdit = () => {
    cancelExamNameEditRef.current = false
    setExamNameDraft(examName)
    setIsEditingExamName(true)
  }
  const saveExamName = () => {
    if (cancelExamNameEditRef.current) {
      cancelExamNameEditRef.current = false
      setIsEditingExamName(false)
      return
    }
    const nextName = examNameDraft.trim()
    if (nextName) setTimelineSettings((current) => ({ ...current, examName: nextName }))
    setIsEditingExamName(false)
  }
  const cancelExamNameEdit = () => {
    cancelExamNameEditRef.current = true
    setExamNameDraft(examName)
    setIsEditingExamName(false)
  }

  const deleteMode = Boolean(planInteraction?.deleteReady || subjectInteraction?.deleteReady)
  const deletePointer = subjectInteraction?.deleteReady ? subjectInteraction : planInteraction?.mode === 'move' && planInteraction.deleteReady ? planInteraction : null

  return <main className={`app-shell ${deleteMode ? 'delete-mode' : ''}`}>
    <header className="topbar">
      <div className="brand-copy"><h1>Study Planner</h1></div>
    </header>

    <section className="planner-heading"><div><h2 className="exam-name-heading">{isEditingExamName
      ? <input ref={examNameInputRef} className="exam-name-input" value={examNameDraft} size={Math.max(4, examNameDraft.length + 1)} aria-label="시험 이름" onChange={(event) => setExamNameDraft(event.target.value)} onBlur={saveExamName} onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') { event.preventDefault(); cancelExamNameEdit() }
      }} />
      : <button className="exam-name-button" type="button" onClick={startExamNameEdit} title="시험 이름 수정"><span>{examName}</span><i aria-hidden="true">✎</i></button>}
    </h2>{isEditingPeriod
      ? <div className="period-editor" onBlur={handlePeriodBlur} onKeyDown={(event) => {
        if (event.key === 'Enter') { event.preventDefault(); savePeriodEdit() }
        if (event.key === 'Escape') { event.preventDefault(); cancelPeriodEdit() }
      }}><input ref={periodStartInputRef} type="date" value={periodDraft.startDate} aria-label="타임라인 시작일" onChange={(event) => setPeriodDraft({ ...periodDraft, startDate: event.target.value })} /><span>—</span><input type="date" value={periodDraft.endDate} aria-label="타임라인 종료일" onChange={(event) => setPeriodDraft({ ...periodDraft, endDate: event.target.value })} /></div>
      : <button className="period-label period-label-button" type="button" onClick={startPeriodEdit} title="기간 수정"><span>{formatPeriodDate(timelineSettings.startDate)} — {formatPeriodDate(timelineSettings.endDate)}</span><i aria-hidden="true">✎</i></button>}
    </div></section>

    <section className="timeline-card" ref={timelineCardRef} aria-label="시험 공부 타임라인"><div className="timeline-scroll" ref={timelineScrollRef}><div className="timeline" style={{ '--day-width': `${DAY_WIDTH}px`, '--day-count': dates.length } as CSSProperties}>
      <div className="corner-cell" aria-hidden="true" />
      <div className="date-header">{dates.map((date, index) => <div className={`date-cell ${date.key === TODAY ? 'today' : ''}`} key={date.key}>
        {(index === 0 || dates[index - 1].month !== date.month) && <small className="month-label">{date.month}월</small>}
        <span>{date.weekday}</span><strong>{date.day}</strong>{date.key === TODAY && <em>TODAY</em>}
      </div>)}</div>
      {!subjects.length && <div className="empty-state"><strong>첫 과목을 추가해 보세요.</strong><span>과목을 만들면 이곳에 공부 타임라인이 표시됩니다.</span><button className="button primary" type="button" onClick={openNewSubject}>＋ 과목 추가</button></div>}
      {subjects.map((subject) => {
        const plansWithPreview = plans.map((plan) => planInteraction?.planId === plan.id ? { ...plan, startDate: planInteraction.previewStartDate, endDate: planInteraction.previewEndDate } : plan)
        const subjectPlans = assignPlanRows(plansWithPreview.filter((plan) => plan.subjectId === subject.id && plan.endDate >= timelineSettings.startDate && plan.startDate <= timelineSettings.endDate))
        const activeCreation = inlinePlanCreation?.subjectId === subject.id ? inlinePlanCreation : null
        const activeEdit = inlinePlanEdit && subjectPlans.some((plan) => plan.id === inlinePlanEdit.planId) ? inlinePlanEdit : null
        const availableRowForRange = (startDate: string, endDate: string) => {
          const occupiedRows = new Set(subjectPlans.filter((plan) => plan.startDate <= endDate && plan.endDate >= startDate).map((plan) => plan.row))
          let row = 0; while (occupiedRows.has(row)) row += 1
          return row
        }
        const creationStartIndex = activeCreation ? dateIndex(activeCreation.startDate) : 0
        const creationEndIndex = activeCreation ? dateIndex(activeCreation.endDate) : 0
        const creationRow = activeCreation ? availableRowForRange(activeCreation.startDate, activeCreation.endDate) : 0
        const hoveredDate = creationHover?.subjectId === subject.id ? dates[creationHover.dateIndex]?.key : null
        const hoveredEndDate = creationHover?.subjectId === subject.id ? dates[Math.min(creationHover.dateIndex + 1, dates.length - 1)]?.key : null
        const ghostRow = hoveredDate && hoveredEndDate ? availableRowForRange(hoveredDate, hoveredEndDate) : 0
        const rowCount = Math.max(1, ...subjectPlans.map((plan) => plan.row + 1), activeCreation ? creationRow + 1 : 0); const laneHeight = Math.max(96, PLAN_ROW_PITCH * rowCount + 52); const examIndex = dateIndex(subject.examDate)
        const isSubjectDragging = subjectInteraction?.subjectId === subject.id && subjectInteraction.moved
        return <div className="subject-row" key={subject.id}>
          <div className={`subject-cell ${inlineSubjectEdit?.subjectId === subject.id ? 'editing' : ''} ${isSubjectDragging ? 'dragging' : ''} ${isSubjectDragging && subjectInteraction.deleteReady ? 'delete-ready' : ''}`} style={{ height: laneHeight }} onPointerDown={(event) => beginSubjectInteraction(event, subject)} onDoubleClick={(event) => { if (!(event.target instanceof HTMLInputElement)) startSubjectEdit(subject) }}>{inlineSubjectEdit?.subjectId === subject.id ? <input ref={inlineSubjectInputRef} className="subject-name-input" value={inlineSubjectEdit.name} aria-label={`${subject.name} 과목 이름 수정`} onChange={(event) => setInlineSubjectEdit({ ...inlineSubjectEdit, name: event.target.value })} onBlur={saveSubjectInline} onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); saveSubjectInline() }
              if (event.key === 'Escape') { event.preventDefault(); setInlineSubjectEdit(null) }
            }} />
            : <button className="subject-name-button" type="button" tabIndex={-1} title="더블클릭하여 수정 · 바깥으로 드래그하여 삭제"><strong>{subject.name}</strong></button>}</div>
          <div className={`subject-track ${(activeCreation || activeEdit) && isInlineTypeMenuOpen ? 'has-inline-menu' : ''}`} style={{ height: laneHeight }} onPointerDown={handleTrackPointerDown} onPointerMove={(event) => handleTrackPointerMove(event, subject.id)} onPointerLeave={() => setCreationHover((current) => current?.subjectId === subject.id ? null : current)} onClick={(event) => handleTrackClick(event, subject.id)}>
            {creationHover?.subjectId === subject.id && !activeCreation && <div className="creation-cell-hover" style={{ left: creationHover.dateIndex * DAY_WIDTH + 4, width: Math.min(2, dates.length - creationHover.dateIndex) * DAY_WIDTH - 8, top: PLAN_TOP + ghostRow * PLAN_ROW_PITCH }} />}
            {todayIndex >= 0 && <div className="today-line" style={{ left: todayIndex * DAY_WIDTH + DAY_WIDTH / 2 }} />}
            {subjectPlans.map((plan) => { const start = Math.max(0, dateIndex(plan.startDate)); const rawEnd = dateIndex(plan.endDate); const end = rawEnd < 0 ? dates.length - 1 : rawEnd; const isAdjusting = planInteraction?.planId === plan.id; const planStyle = { left: start * DAY_WIDTH + 4, width: (end - start + 1) * DAY_WIDTH - 8, top: PLAN_TOP + plan.row * PLAN_ROW_PITCH }; if (inlinePlanEdit?.planId === plan.id) return <div key={plan.id}>{renderInlineEditor({ draft: inlinePlanEdit, style: planStyle, ariaLabel: `${plan.title} 계획 내용 수정`, onTitleChange: (title) => setInlinePlanEdit({ ...inlinePlanEdit, title }), onCommit: saveInlinePlanEdit, onCancel: cancelInlinePlanEdit, saveOnBlur: true })}</div>; return <div className={`study-plan type-${plan.type} ${plan.completed ? 'completed' : ''} ${isAdjusting ? 'adjusting' : ''} ${isAdjusting && planInteraction?.deleteReady ? 'delete-ready' : ''}`} key={plan.id} style={planStyle} title={planDisplayTitle(plan)}>
              <span className="resize-handle resize-handle-left" role="separator" aria-label={`${plan.title} 시작일 조정`} onPointerDown={(event) => beginPlanInteraction(event, plan, 'resize-start')} />
              <button className="plan-check" type="button" aria-label={`${plan.title} ${plan.completed ? '미완료로 변경' : '완료로 변경'}`} aria-pressed={plan.completed} onPointerDown={(event) => event.stopPropagation()} onClick={() => togglePlan(plan.id)}>{plan.completed ? '✓' : ''}</button>
              <button className="plan-content" type="button" onPointerDown={(event) => beginPlanInteraction(event, plan, 'move')} onDoubleClick={() => { if (!suppressPlanClickRef.current) startInlinePlanEdit(plan) }} title="더블클릭하여 수정 · 드래그하여 이동"><strong>{planDisplayTitle(plan)}</strong></button>
              <span className="resize-handle resize-handle-right" role="separator" aria-label={`${plan.title} 종료일 조정`} onPointerDown={(event) => beginPlanInteraction(event, plan, 'resize-end')} />
            </div> })}
            {activeCreation && renderInlineEditor({ draft: activeCreation, style: { left: creationStartIndex * DAY_WIDTH + 4, width: (creationEndIndex - creationStartIndex + 1) * DAY_WIDTH - 8, top: PLAN_TOP + creationRow * PLAN_ROW_PITCH }, ariaLabel: `${subject.name} ${activeCreation.startDate} 계획 제목`, onTitleChange: (title) => setInlinePlanCreation({ ...activeCreation, title }), onCommit: createInlinePlan, onCancel: cancelInlinePlan, saveOnBlur: false })}
            {examIndex >= 0 && <div className="exam-marker" style={{ left: examIndex * DAY_WIDTH + DAY_WIDTH / 2 }}><span /><strong>시험</strong></div>}
          </div>
        </div>
      })}
      {!!subjects.length && <><div className="add-subject-cell"><button type="button" onClick={openNewSubject}>＋ 과목 추가</button></div><div className="add-subject-track" aria-hidden="true" /></>}
    </div></div></section>
    {deletePointer && <div className="delete-drag-icon" style={{ transform: `translate3d(${Math.max(4, Math.min(deletePointer.pointerX + 16, window.innerWidth - 28))}px, ${Math.max(4, Math.min(deletePointer.pointerY + 16, window.innerHeight - 28))}px, 0)` }} role="status" aria-label="놓으면 삭제됩니다"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></svg></div>}
    {subjectInteraction?.moved && <div className={`subject-drag-preview ${subjectInteraction.deleteReady ? 'delete-ready' : ''}`} style={{ width: subjectInteraction.cellWidth, height: subjectInteraction.cellHeight, transform: `translate3d(${subjectInteraction.cellLeft + subjectInteraction.pointerX - subjectInteraction.originX}px, ${subjectInteraction.cellTop + subjectInteraction.pointerY - subjectInteraction.originY}px, 0)` }} aria-hidden="true"><strong>{subjectInteraction.subjectName}</strong></div>}

    {pendingSubjectDeletion && <div className="subject-delete-backdrop" role="presentation" onPointerDown={(event) => { if (event.target === event.currentTarget) setPendingSubjectDeletion(null) }}><section className="subject-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="subject-delete-message">
      <p id="subject-delete-message">{pendingSubjectDeletion.planCount
        ? <>‘{pendingSubjectDeletion.subjectName}’ 과목과 계획 {pendingSubjectDeletion.planCount}개를 삭제하시겠습니까?</>
        : <>‘{pendingSubjectDeletion.subjectName}’ 과목을 삭제하시겠습니까?</>}</p>
      <footer><button autoFocus className="cancel-delete" type="button" onClick={() => setPendingSubjectDeletion(null)}>취소</button><button className="confirm-delete" type="button" onClick={() => removeSubject(pendingSubjectDeletion.subjectId)}>삭제</button></footer>
    </section></div>}

    {modal === 'subject' && <Modal title="과목 추가" description="시험을 준비할 과목과 시험일을 입력하세요." onClose={closeModal}><form className="modal-form" onSubmit={saveSubject}>
      <label><span>과목 이름</span><input autoFocus value={subjectName} onChange={(event) => setSubjectName(event.target.value)} placeholder="예: 운영체제" /></label>
      <label><span>시험 날짜</span><input type="date" value={subjectExamDate} onChange={(event) => setSubjectExamDate(event.target.value)} /></label>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <footer className="modal-actions"><span /><button className="button secondary" type="button" onClick={closeModal}>취소</button><button className="button primary" type="submit">과목 추가</button></footer>
    </form></Modal>}

  </main>
}

export default App
