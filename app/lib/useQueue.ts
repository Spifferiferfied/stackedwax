import { useCallback, useEffect, useState } from "react"
import type { QueueItem } from "../types"
import { supabaseBrowser } from "./supabase-browser"

interface UseQueueResult {
  queue: QueueItem[]
  loading: boolean
  error: string | null
  optimisticRemove: (id: string) => void
  optimisticNext: () => void
}

export function useQueue(username: string): UseQueueResult {
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchQueue = useCallback(async () => {
    setError(null)
    const { data, error } = await supabaseBrowser
      .from("queue_items")
      .select("*")
      .eq("username", username)
      .order("position", { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      const normalized = (data ?? []).map((item) => {
        const rd = item.release_data
        const info = rd?.basic_information ?? rd
        return {
          ...item,
          release_data: {
            id: rd.id ?? info.id,
            title: info.title,
            artist: info.artists?.map((a: { name: string }) => a.name).join(", ") ?? info.artist,
            year: info.year,
            cover_image: info.cover_image,
          },
        }
      })
      setQueue(normalized)
    }
    setLoading(false)
  }, [username])

  const optimisticRemove = useCallback((id: string) => {
    setQueue((prev) =>
      prev
        .filter((item) => item.id !== id)
        .map((item, i) => ({ ...item, position: i }))
    )
  }, [])

  const optimisticNext = useCallback(() => {
    setQueue((prev) =>
      prev.slice(1).map((item, i) => ({ ...item, position: i }))
    )
  }, [])

  useEffect(() => {
    if (!username) return

    fetchQueue()

    const channel = supabaseBrowser
      .channel(`queue:${username}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "queue_items",
          filter: `username=eq.${username}`,
        },
        () => fetchQueue()
      )
      .subscribe()

    return () => {
      supabaseBrowser.removeChannel(channel)
    }
  }, [username, fetchQueue])

  return { queue, loading, error, optimisticRemove, optimisticNext }
}
