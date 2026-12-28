import { NavLink } from "react-router-dom"
import { twMerge } from "tailwind-merge"
import { AuthPanel } from "./AuthPanel"

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/journal", label: "Stories", end: false },
  { to: "/badges", label: "Badges", end: false },
  { to: "/media", label: "Media", end: false },
] as const

export function TopNav() {
  return (
    <nav className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur supports-[backdrop-filter]:bg-zinc-900/80">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <NavLink
          to="/"
          end
          className="text-lg font-bold tracking-tight shrink-0 text-zinc-100 hover:text-violet-300 transition-colors"
        >
          Life Tracker
        </NavLink>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 min-w-0">
        <div className="flex gap-1 overflow-x-auto pb-0.5 sm:pb-0 -mx-1 px-1 snap-x snap-mandatory">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                twMerge(
                  "snap-start shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-violet-600 text-white"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <AuthPanel />
        </div>
      </div>
    </nav>
  )
}