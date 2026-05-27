import { useEffect, useState } from "react"
import type { Release } from "../types"

interface UseCollectionResult {
  releases: Release[]
  loading: boolean
  error: string | null
  totalPages: number
}

function toSortName(name: string): string {
  return name
    .replace(/^(the|a|an)\s+/i, "")
    .replace(/["""''`]/g, "")
    .trim()
}

export function useCollection(
  username: string,
  perPage: number = 100,
  sort: string = "artist"
): UseCollectionResult {
  const [releases, setReleases] = useState<Release[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState<number>(1)

  useEffect(() => {
    if (!username) {
      setError("Username is required")
      setLoading(false)
      return
    }

    let cancelled = false

    const fetchAll = async () => {
      setLoading(true)
      setError(null)
      setReleases([])

      let currentPage = 1
      let pages = 1

      while (currentPage <= pages) {
        if (cancelled) break

        try {
          const res = await fetch(
            `/api/collection/${username}?page=${currentPage}&per_page=${perPage}&sort=${sort}`
          )

          if (!res.ok) {
            throw new Error(`Error: ${res.status}`)
          }

          const data = await res.json()

          if (cancelled) break

          // biome-ignore lint/suspicious/noExplicitAny: Discogs API response
          const items = data.releases.map((item: any) => {
            // biome-ignore lint/suspicious/noExplicitAny: Discogs API response
            const artists: any[] = item.basic_information.artists ?? []
            const artist = artists.map((a) => a.name).join(", ")
            const sort_name = artists.map((a) => toSortName(a.name)).join(", ")
            return {
              id: item.id,
              release_id: item.basic_information.id,
              title: item.basic_information.title,
              artist,
              sort_name,
              year: item.basic_information.year,
              cover_image: item.basic_information.cover_image,
            }
          })

          pages = data.pagination.pages
          setTotalPages(pages)
          setReleases((prev) => {
            const existingIds = new Set(prev.map((r) => r.id))
            const unique = items.filter((r: Release) => !existingIds.has(r.id))
            return [...prev, ...unique]
          })

          currentPage++
        } catch (err: unknown) {
          if (!cancelled) {
            if (err instanceof Error) {
              setError(err.message)
            } else {
              setError("An unknown error occurred.")
            }
          }
          break
        }
      }

      if (!cancelled) setLoading(false)
    }

    fetchAll()

    return () => {
      cancelled = true
    }
  }, [username, perPage, sort])

  const dedupedReleases = [...new Map(releases.map((r) => [r.id, r])).values()]

  return { releases: dedupedReleases, loading, error, totalPages }
}
