import { format, isToday, getWeek } from "date-fns"
import { useHabits } from "../context/useHabits"
import { Button } from "./Button"

type HeaderProps = {
  visibleDates: Date[]
  onPrev: () => void
  onNext: () => void
}

export function Header({ visibleDates, onNext, onPrev }: HeaderProps) {
  const { habits } = useHabits()

  const doneToday = habits.filter(h =>
    h.completions.some(c => isToday(c)),
  ).length

  const dateRange = `${format(visibleDates[0], "MMM d")} - ${format(visibleDates.at(-1)!, "MMM d")}`
  const weekNumber = getWeek(visibleDates[0]);

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-1 min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold">Habit Tracker</h1>
        <span className="text-zinc-400 text-sm">
          {doneToday} / {habits.length} done today
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:items-end shrink-0">
        <span className="text-zinc-400 text-sm">{dateRange}</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-400 text-sm">week {weekNumber}</span>
          <Button onClick={onPrev}>Prev</Button>
          <Button
            onClick={onNext}
            disabled={visibleDates.some(d => isToday(d))}
          >
            Next
          </Button>
        </div>
      </div>
    </header>
  )
}
