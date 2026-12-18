import type { ComponentProps } from "react"
import { twMerge } from "tailwind-merge"

const fieldClass =
  "w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"

type FieldProps = ComponentProps<"input">

export function Field({ className, ...props }: FieldProps) {
  return <input className={twMerge(fieldClass, className)} {...props} />
}

type TextAreaProps = ComponentProps<"textarea">

export function TextArea({ className, ...props }: TextAreaProps) {
  return (
    <textarea
      className={twMerge(fieldClass, "min-h-32 resize-y", className)}
      {...props}
    />
  )
}

type SelectProps = ComponentProps<"select">

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select className={twMerge(fieldClass, className)} {...props}>
      {children}
    </select>
  )
}

type LabelProps = {
  children: React.ReactNode
  htmlFor?: string
  className?: string
}

export function Label({ children, htmlFor, className }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={twMerge("text-sm font-medium text-zinc-300", className)}
    >
      {children}
    </label>
  )
}