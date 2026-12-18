import { format } from "date-fns"
import { type FormEvent, useCallback, useState } from "react"
import { Button } from "../components/Button"
import { Field, Label, TextArea } from "../components/Field"
import { AppLayout } from "../layout/AppLayout"
import { deleteStory, listStories, saveStory } from "../services/storyService"
import type { Story } from "../types/models"

export function JournalPage() {
  const [stories, setStories] = useState<Story[]>(() => listStories())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")

  const resetForm = useCallback(() => {
    setEditingId(null)
    setTitle("")
    setBody("")
  }, [])

  const refresh = useCallback(() => {
    setStories(listStories())
  }, [])

  const startNew = () => {
    resetForm()
    setEditingId("__new__")
  }

  const startEdit = (story: Story) => {
    setEditingId(story.id)
    setTitle(story.title)
    setBody(story.body)
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (trimmedTitle === "") return

    saveStory({
      id: editingId === "__new__" ? undefined : (editingId ?? undefined),
      title: trimmedTitle,
      body,
    })
    refresh()
    resetForm()
  }

  const handleDelete = (id: string) => {
    deleteStory(id)
    if (editingId === id) resetForm()
    refresh()
  }

  return (
    <AppLayout width="lg">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Journal</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Stories saved in your browser
          </p>
        </div>
        <Button type="button" onClick={startNew} className="self-start sm:self-auto">
          New story
        </Button>
      </header>

      {editingId != null && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-zinc-800 bg-zinc-800/50 p-4 flex flex-col gap-3"
        >
          <FormGroup>
            <Label htmlFor="story-title">Title</Label>
            <Field
              id="story-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Story title"
              required
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="story-body">Story</Label>
            <TextArea
              id="story-body"
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write here..."
            />
          </FormGroup>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {stories.length === 0 ? (
        <p className="text-center text-zinc-500 py-12">
          No stories yet. Tap &quot;New story&quot; to start your journal.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {stories.map(story => (
            <li
              key={story.id}
              className="rounded-xl bg-zinc-800 p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
            >
              <FormGroup className="flex-1 min-w-0">
                <h2 className="font-semibold text-lg truncate">{story.title}</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Updated {format(story.updatedAt, "MMM d, yyyy · HH:mm")}
                </p>
                {story.body.trim() !== "" && (
                  <p className="text-sm text-zinc-400 mt-2 line-clamp-3 whitespace-pre-wrap">
                    {story.body}
                  </p>
                )}
              </FormGroup>
              <div className="flex gap-2 shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  className="text-sm"
                  onClick={() => startEdit(story)}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost-destructive"
                  className="text-sm"
                  onClick={() => handleDelete(story.id)}
                >
                  Delete
                </Button>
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
  return <div className={className ?? "flex flex-col gap-1.5"}>{children}</div>
}