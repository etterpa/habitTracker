import type { FormEvent } from "react"
import { useState } from "react"
import { Button } from "../components/Button"
import { Field, Label, Select } from "../components/Field"
import { AppLayout } from "../layout/AppLayout"
import {
  addMediaItem,
  deleteMediaItem,
  listMedia,
  moveMediaItem,
  updateMediaItem,
} from "../services/mediaService"
import type { MediaItem, MediaKind } from "../types/models"

export function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>(() => listMedia())
  const [newTitle, setNewTitle] = useState("")
  const [newKind, setNewKind] = useState<MediaKind>("film")

  const refresh = () => setItems(listMedia())

  const handleAdd = (e: FormEvent) => {
    e.preventDefault()
    const title = newTitle.trim()
    if (title === "") return
    addMediaItem({ title, kind: newKind })
    setNewTitle("")
    refresh()
  }

  return (
    <AppLayout width="lg">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold">Media</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Films and songs — reorder and save locally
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
              onChange={refresh}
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
  onChange: () => void
}

function MediaRow({ item, index, total, onChange }: MediaRowProps) {
  const [title, setTitle] = useState(item.title)
  const [kind, setKind] = useState(item.kind)

  const persistField = () => {
    if (title.trim() === "") return
    updateMediaItem(item.id, { title: title.trim(), kind })
    onChange()
  }

  return (
    <li className="rounded-xl bg-zinc-800 p-3 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 sm:w-24 shrink-0">
        <span className="text-xs font-mono text-zinc-500 w-6 text-right">
          {index + 1}
        </span>
        <div className="flex gap-1">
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
          updateMediaItem(item.id, { title: title.trim() || item.title, kind: next })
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