const STORAGE_KEY = 'exam-study-planner:v1'

export type PlannerData<TSubject, TPlan, TSettings = undefined> = {
  subjects: TSubject[]
  plans: TPlan[]
  settings?: TSettings
}

export function parsePlannerData<TSubject, TPlan, TSettings = undefined>(
  rawValue: string | null,
  fallback: PlannerData<TSubject, TPlan, TSettings>,
): PlannerData<TSubject, TPlan, TSettings> {
  if (!rawValue) return fallback

  try {
    const parsed = JSON.parse(rawValue) as Partial<PlannerData<TSubject, TPlan, TSettings>>
    if (!Array.isArray(parsed.subjects) || !Array.isArray(parsed.plans)) return fallback
    return { subjects: parsed.subjects, plans: parsed.plans, settings: parsed.settings ?? fallback.settings }
  } catch {
    return fallback
  }
}

export function loadPlannerData<TSubject, TPlan, TSettings = undefined>(fallback: PlannerData<TSubject, TPlan, TSettings>) {
  return parsePlannerData(localStorage.getItem(STORAGE_KEY), fallback)
}

export function savePlannerData<TSubject, TPlan, TSettings = undefined>(data: PlannerData<TSubject, TPlan, TSettings>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}
