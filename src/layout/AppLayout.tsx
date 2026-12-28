import type { ReactNode } from "react"
import { AuthNotice } from "../components/AuthNotice"
import { TopNav } from "../components/TopNav"

type AppLayoutProps = {
  children: ReactNode
  width?: "md" | "lg"
}

export function AppLayout({ children, width = "md" }: AppLayoutProps) {
  const maxWidth = width === "lg" ? "max-w-4xl" : "max-w-2xl"

  return (
    <div className="min-h-dvh flex flex-col">
      <TopNav />
      <AuthNotice />
      <main
        className={`${maxWidth} w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 flex flex-col gap-4 flex-1 pb-[max(1rem,env(safe-area-inset-bottom))]`}
      >
        {children}
      </main>
    </div>
  )
}