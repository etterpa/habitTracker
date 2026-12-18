export type Story = {
  id: string
  title: string
  body: string
  updatedAt: Date
}

export type Badge = {
  id: string
  title: string
  link: string
  imageUrl: string
}

export type MediaKind = "film" | "song"

export type MediaItem = {
  id: string
  title: string
  kind: MediaKind
}