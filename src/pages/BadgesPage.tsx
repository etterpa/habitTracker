import { type FormEvent, useRef, useState } from "react"
import { Button } from "../components/Button"
import { Field, Label } from "../components/Field"
import { AppLayout } from "../layout/AppLayout"
import { deleteBadge, listBadges, saveBadge } from "../services/badgeService"
import type { Badge } from "../types/models"

export function BadgesPage() {
  const [badges, setBadges] = useState<Badge[]>(() => listBadges())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState("")
  const [link, setLink] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  const refresh = () => setBadges(listBadges())

  const resetForm = () => {
    setEditingId(null)
    setTitle("")
    setLink("")
    setImageUrl("")
    if (fileRef.current) fileRef.current.value = ""
  }

  const openNew = () => {
    resetForm()
    setEditingId("__new__")
  }

  const openEdit = (badge: Badge) => {
    setEditingId(badge.id)
    setTitle(badge.title)
    setLink(badge.link)
    setImageUrl(badge.imageUrl)
  }

  const handleFile = (file: File | undefined) => {
    if (file == null) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") setImageUrl(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (trimmedTitle === "") return

    saveBadge({
      id: editingId === "__new__" ? undefined : (editingId ?? undefined),
      title: trimmedTitle,
      link: link.trim(),
      imageUrl,
    })
    refresh()
    resetForm()
  }

  const handleDelete = (id: string) => {
    deleteBadge(id)
    if (editingId === id) resetForm()
    refresh()
  }

  return (
    <AppLayout width="lg">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Badges</h1>
          <p className="text-sm text-zinc-400 mt-1">Cards with photo, title, and link</p>
        </div>
        <Button type="button" onClick={openNew} className="self-start sm:self-auto">
          Add badge
        </Button>
      </header>

      {editingId != null && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-zinc-800 bg-zinc-800/50 p-4 grid gap-3 sm:grid-cols-2"
        >
          <FormGroup className="sm:col-span-2">
            <Label htmlFor="badge-title">Title</Label>
            <Field
              id="badge-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
          </FormGroup>
          <FormGroup className="sm:col-span-2">
            <Label htmlFor="badge-link">Link</Label>
            <Field
              id="badge-link"
              type="url"
              value={link}
              onChange={e => setLink(e.target.value)}
              placeholder="https://..."
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="badge-image-url">Image URL</Label>
            <Field
              id="badge-image-url"
              type="url"
              value={imageUrl.startsWith("data:") ? "" : imageUrl}
              onChange={e => setImageUrl(e.target.value)}
              placeholder="https://..."
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="badge-file">Upload photo</Label>
            <input
              ref={fileRef}
              id="badge-file"
              type="file"
              accept="image/*"
              className="block w-full text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-700 file:px-3 file:py-2 file:text-zinc-100"
              onChange={e => handleFile(e.target.files?.[0])}
            />
          </FormGroup>
          {imageUrl !== "" && (
            <div className="sm:col-span-2">
              <img
                src={imageUrl}
                alt="Preview"
                className="h-32 w-full object-cover rounded-lg border border-zinc-700"
              />
            </div>
          )}
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {badges.length === 0 ? (
        <p className="text-center text-zinc-500 py-12">No badges yet.</p>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map(badge => (
            <li
              key={badge.id}
              className="rounded-xl bg-zinc-800 overflow-hidden flex flex-col border border-zinc-700/50"
            >
              {badge.imageUrl !== "" ? (
                <img
                  src={badge.imageUrl}
                  alt=""
                  className="h-40 w-full object-cover"
                />
              ) : (
                <div className="h-40 w-full bg-zinc-700/50 flex items-center justify-center text-zinc-500 text-sm">
                  No image
                </div>
              )}
              <div className="p-4 flex flex-col gap-3 flex-1">
                <h2 className="font-semibold leading-snug">{badge.title}</h2>
                {badge.link !== "" && (
                  <a
                    href={badge.link}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-sm text-violet-400 hover:text-violet-300 truncate"
                  >
                    {badge.link}
                  </a>
                )}
                <div className="flex gap-2 mt-auto pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="text-sm flex-1"
                    onClick={() => openEdit(badge)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost-destructive"
                    className="text-sm"
                    onClick={() => handleDelete(badge.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AppLayout>
  )
}

function FormGroup({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className ?? "flex flex-col gap-1.5"}>{children}</div>
  )
}