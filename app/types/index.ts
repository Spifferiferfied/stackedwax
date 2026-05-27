export interface Release {
  id: number
  release_id: number
  title: string
  artist: string
  sort_name: string
  year: number
  cover_image: string
}

export interface TracklistItem {
  position: string
  title: string
  duration: string
}

export interface QueueItem {
  id: string
  username: string
  queue_id: string
  release_data: Release
  folder_name: string | null
  position: number
  created_at: string
}
