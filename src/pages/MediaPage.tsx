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
import type { MediaItem, MediaKind } from "../types/models"

const DRAG_ID_MIME = "application/x-habit-media-id"

export function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>(() => listMedia())
  const [newTitle, setNewTitle] = useState("")
  const [newKind, setNewKind] = useState<MediaKind>("film")
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const refresh = () => setItems(listMedia())

  const handleAdd = (e: FormEvent) => {
    e.preventDefault()
    const title = newTitle.trim()
    if (title === "") return
    addMediaItem({ title, kind: newKind })
    setNewTitle("")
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
          Drag the handle to reorder, or use arrows. Saved locally.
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
        <div className="flex flex-col gap-1.5 w-full sm:w-36">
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
        <Button type="submit" className="sm:mb-0.5 w-full sm:w-auto">
          Add
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="text-center text-zinc-500 py-12">List is empty.</p>
      ) : (
        <ul className="flex flex-col gap-2">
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
  const [kind, setKind] = useState(item.kind)

  const persistField = () => {
    if (title.trim() === "") return
    updateMediaItem(item.id, { title: title.trim(), kind })
    onChange()
  }

  return (
    <li
      className={twMerge(
        "rounded-xl bg-zinc-800 p-3 flex flex-col gap-3 sm:flex-row sm:items-center transition-shadow",
        isDragging && "opacity-50",
        isDragOver && "ring-2 ring-violet-500 ring-offset-2 ring-offset-zinc-900",
      )}
      onDragOver={e => onDragOver(e, item.id)}
      onDrop={e => onDrop(e, item.id)}
      onDragLeave={() => onDragLeave(item.id)}
    >
      <div className="flex items-center gap-2 sm:w-32 shrink-0">
        <button
          type="button"
          draggable
          onDragStart={e => onDragStart(e, item.id)}
          onDragEnd={onDragEnd}
          className="touch-none cursor-grab active:cursor-grabbing rounded-lg px-2 py-3 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
          aria-label="Drag to reorder"
          title="Drag to reorder"
        >
          <GripIcon />
        </button>
        <span className="text-xs font-mono text-zinc-500 w-6 text-right">
          {index + 1}
        </span>
        <div className="flex gap-1 sm:hidden">
          <Button
            type="button"
            variant="secondary"
            className="px-2 text-xs"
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
            className="px-2 text-xs"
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
      <Field
        value={title}
        onChange={e => setTitle(e.target.value)}
        onBlur={persistField}
        className="flex-1 min-w-0"
      />
      <Select
        value={kind}
        onChange={e => {
          const next = e.target.value as MediaKind
          setKind(next)
          updateMediaItem(item.id, {
            title: title.trim() || item.title,
            kind: next,
          })
          onChange()
        }}
        className="w-full sm:w-32"
      >
        <option value="film">Film</option>
        <option value="song">Song</option>
      </Select>
      <Button
        type="button"
        variant="ghost-destructive"
        className="text-sm self-end sm:self-auto"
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