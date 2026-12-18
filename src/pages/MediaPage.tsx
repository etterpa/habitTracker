import type { DragEvent, FormEvent } from "react"
import { useState } from "react"
import { twMerge } from "tailwind-merge"
import { Button } from "../components/Button"
import { Field, Label, Select } from "../components/Field"
import { AppLayout } from "../layout/AppLayout"
import {
  addMediaItem,
  deleteMediaItem,
  listMedia,
  moveMediaItem,
  reorderMediaItem,
  updateMediaItem,
} from "../services/mediaService"
import type { MediaItem, MediaKind, MediaRating } from "../types/models"

const DRAG_ID_MIME = "application/x-habit-media-id"

const RATINGS: MediaRating[] = [0, 1, 2, 3, 4, 5]

export function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>(() => listMedia())
  const [newTitle, setNewTitle] = useState("")
  const [newKind, setNewKind] = useState<MediaKind>("film")
  const [newRating, setNewRating] = useState<MediaRating>(0)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const refresh = () => setItems(listMedia())

  const handleAdd = (e: FormEvent) => {
    e.preventDefault()
    const title = newTitle.trim()
    if (title === "") return
    addMediaItem({ title, kind: newKind, rating: newRating })
    setNewTitle("")
    setNewRating(0)
    refresh()
  }

  const handleDragStart = (e: DragEvent, id: string) => {
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData(DRAG_ID_MIME, id)
    setDraggingId(id)
  }

  const handleDragEnd = () => {
    setDraggingId(null)
    setDragOverId(null)
  }

  const handleDragOver = (e: DragEvent, targetId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverId(targetId)
  }

  const handleDrop = (e: DragEvent, targetId: string) => {
    e.preventDefault()
    const draggedId = e.dataTransfer.getData(DRAG_ID_MIME)
    setDragOverId(null)
    setDraggingId(null)
    if (draggedId === "" || draggedId === targetId) return
    reorderMediaItem(draggedId, targetId)
    refresh()
  }

  return (
    <AppLayout width="lg">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold">Media</h1>
        <p className="text-sm text-zinc-400 mt-1">
          One line per item — type badge top-left, rating top-right. Click badges
          to edit.
        </p>
      </header>

      <form
        onSubmit={handleAdd}
        className="rounded-xl bg-zinc-800 p-4 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <Label htmlFor="media-title">Title</Label>
          <Field
            id="media-title"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="Film or song name"
          />
        </div>
        <div className="flex flex-col gap-1.5 w-full sm:w-28">
          <Label htmlFor="media-kind">Type</Label>
          <Select
            id="media-kind"
            value={newKind}
            onChange={e => setNewKind(e.target.value as MediaKind)}
          >
            <option value="film">Film</option>
            <option value="song">Song</option>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5 w-full sm:w-28">
          <Label htmlFor="media-rating">Rating</Label>
          <Select
            id="media-rating"
            value={newRating}
            onChange={e =>
              setNewRating(Number(e.target.value) as MediaRating)
            }
          >
            {RATINGS.map(r => (
              <option key={r} value={r}>
                ★ {r}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" className="sm:mb-0.5 w-full sm:w-auto">
          Add
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="text-center text-zinc-500 py-12">List is empty.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item, index) => (
            <MediaRow
              key={item.id}
              item={item}
              index={index}
              total={items.length}
              isDragging={draggingId === item.id}
              isDragOver={dragOverId === item.id && draggingId !== item.id}
              onChange={refresh}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onDragLeave={id => {
                setDragOverId(current => (current === id ? null : current))
              }}
            />
          ))}
        </ul>
      )}
    </AppLayout>
  )
}

type MediaRowProps = {
  item: MediaItem
  index: number
  total: number
  isDragging: boolean
  isDragOver: boolean
  onChange: () => void
  onDragStart: (e: DragEvent, id: string) => void
  onDragEnd: () => void
  onDragOver: (e: DragEvent, targetId: string) => void
  onDrop: (e: DragEvent, targetId: string) => void
  onDragLeave: (id: string) => void
}

function MediaRow({
  item,
  index,
  total,
  isDragging,
  isDragOver,
  onChange,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onDragLeave,
}: MediaRowProps) {
  const [title, setTitle] = useState(item.title)

  const persistTitle = () => {
    const trimmed = title.trim()
    if (trimmed === "") {
      setTitle(item.title)
      return
    }
    updateMediaItem(item.id, { title: trimmed })
    onChange()
  }

  const toggleKind = () => {
    const next: MediaKind = item.kind === "film" ? "song" : "film"
    updateMediaItem(item.id, { kind: next })
    onChange()
  }

  const cycleRating = () => {
    const next = ((item.rating + 1) % 6) as MediaRating
    updateMediaItem(item.id, { rating: next })
    onChange()
  }

  return (
    <li
      className={twMerge(
        "flex items-center gap-2 transition-shadow",
        isDragging && "opacity-50",
        isDragOver && "rounded-xl ring-2 ring-violet-500 ring-offset-2 ring-offset-zinc-900",
      )}
      onDragOver={e => onDragOver(e, item.id)}
      onDrop={e => onDrop(e, item.id)}
      onDragLeave={() => onDragLeave(item.id)}
    >
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          draggable
          onDragStart={e => onDragStart(e, item.id)}
          onDragEnd={onDragEnd}
          className="touch-none cursor-grab active:cursor-grabbing rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
          aria-label="Drag to reorder"
          title="Drag to reorder"
        >
          <GripIcon />
        </button>
        <span className="text-[10px] font-mono text-zinc-600 w-4 text-center">
          {index + 1}
        </span>
        <div className="flex flex-col gap-0.5 sm:hidden">
          <Button
            type="button"
            variant="secondary"
            className="px-1.5 py-0.5 text-[10px] min-h-0"
            disabled={index === 0}
            aria-label="Move up"
            onClick={() => {
              moveMediaItem(item.id, "up")
              onChange()
            }}
          >
            ↑
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="px-1.5 py-0.5 text-[10px] min-h-0"
            disabled={index === total - 1}
            aria-label="Move down"
            onClick={() => {
              moveMediaItem(item.id, "down")
              onChange()
            }}
          >
            ↓
          </Button>
        </div>
      </div>

      <div className="relative flex-1 min-w-0 pt-3">
        <KindBadge kind={item.kind} onClick={toggleKind} />
        <RatingBadge rating={item.rating} onClick={cycleRating} />
        <Field
          value={title}
          onChange={e => setTitle(e.target.value)}
          onBlur={persistTitle}
          className="border-zinc-700 bg-zinc-800 pr-12 pl-14 py-2.5 text-sm"
        />
      </div>

      <Button
        type="button"
        variant="ghost-destructive"
        className="text-xs shrink-0 px-2"
        onClick={() => {
          deleteMediaItem(item.id)
          onChange()
        }}
      >
        Delete
      </Button>
    </li>
  )
}

function KindBadge({
  kind,
  onClick,
}: {
  kind: MediaKind
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={twMerge(
        "absolute left-2 top-0 z-10 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-md ring-1 ring-black/20",
        kind === "film"
          ? "bg-sky-600 text-white hover:bg-sky-500"
          : "bg-emerald-600 text-white hover:bg-emerald-500",
      )}
      title="Click to switch film / song"
    >
      {kind === "film" ? "Film" : "Song"}
    </button>
  )
}

function RatingBadge({
  rating,
  onClick,
}: {
  rating: MediaRating
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute right-2 top-0 z-10 flex min-w-[2rem] items-center justify-center gap-0.5 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-amber-950 shadow-md ring-1 ring-amber-600/40 hover:bg-amber-300"
      title="Click to change rating (0–5)"
      aria-label={`Rating ${rating} out of 5`}
    >
      <span className="leading-none" aria-hidden>
        ★
      </span>
      <span>{rating}</span>
    </button>
  )
}

function GripIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden
    >
      <circle cx="5" cy="4" r="1.25" />
      <circle cx="11" cy="4" r="1.25" />
      <circle cx="5" cy="8" r="1.25" />
      <circle cx="11" cy="8" r="1.25" />
      <circle cx="5" cy="12" r="1.25" />
      <circle cx="11" cy="12" r="1.25" />
    </svg>
  )
}