import { useState } from "react"
import { addWeeks, eachDayOfInterval, endOfWeek, startOfWeek } from "date-fns"
import { HabitForm } from "../components/HabitForm"
import { HabitList } from "../components/HabitList"
import { Header } from "../components/Header"
import { HabitProvider } from "../context/HabitProvider"
import { AppLayout } from "../layout/AppLayout"

export function HomePage() {
  const [weekOffset, setWeekOffset] = useState(0)

  const week = addWeeks(new Date(), weekOffset)
  const visibleDates = eachDayOfInterval({
    start: startOfWeek(week, { weekStartsOn: 1 }),
    end: endOfWeek(week, { weekStartsOn: 1 }),
  })

  return (
    <HabitProvider>
      <AppLayout>
        <Header
          visibleDates={visibleDates}
          onNext={() => setWeekOffset(o => o + 1)}
          onPrev={() => setWeekOffset(o => o - 1)}
        />
        <HabitForm />
        <HabitList visibleDates={visibleDates} />
      </AppLayout>
    </HabitProvider>
  )
}