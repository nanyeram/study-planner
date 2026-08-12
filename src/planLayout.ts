export type DateRangePlan = {
  startDate: string
  endDate: string
}

export type PositionedPlan<T> = T & { row: number }

/**
 * 시작일 순서로 계획을 배치하고, 해당 계획과 겹치지 않는 가장 위쪽 층을 재사용한다.
 * 종료일과 다음 시작일이 같은 경우에는 같은 날짜를 차지하므로 겹치는 것으로 본다.
 */
export function assignPlanRows<T extends DateRangePlan>(plans: T[]): PositionedPlan<T>[] {
  const rowEndDates: string[] = []

  return [...plans]
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate))
    .map((plan) => {
      let row = rowEndDates.findIndex((endDate) => endDate < plan.startDate)

      if (row === -1) {
        row = rowEndDates.length
      }

      rowEndDates[row] = plan.endDate
      return { ...plan, row }
    })
}
