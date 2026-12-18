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

export type MediaRating = 0 | 1 | 2 | 3 | 4 | 5

export type MediaItem = {
  id: string
  title: string
  kind: MediaKind
  rating: MediaRating
}