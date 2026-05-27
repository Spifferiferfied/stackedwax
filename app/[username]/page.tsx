"use client"
import Image from "next/image"
import { type JSX, use, useEffect, useState } from "react"
import { useCollection } from "@/app/lib/useCollection"
import { useCurrentUser } from "@/app/lib/useCurrentUser"
import { useQueue } from "@/app/lib/useQueue"
import CollectionList from "../components/CollectionList"
import type { Release, TracklistItem } from "../types"

export default function UserPage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = use(params)
  const { releases, loading, error } = useCollection(username)
  const { queue, optimisticNext, optimisticRemove } = useQueue(username)
  const { user } = useCurrentUser()
  const isOwner = user?.username === username

  const [sort, setSort] = useState<"artist" | "title">("artist")
  const [letterFilter, setLetterFilter] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null)
  const [tracklist, setTracklist] = useState<TracklistItem[]>([])
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    if (!selectedRelease) {
      setTracklist([])
      return
    }
    let cancelled = false
    setDetailLoading(true)
    fetch(`/api/release/${selectedRelease.release_id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setTracklist(data.tracklist ?? [])
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedRelease])

  const nowPlaying = queue[0] ?? null
  const upNext = queue.slice(1, 3)
  const queuedIds = new Set(queue.map((item) => item.release_data.id))
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0"]

  const filteredReleases = [...releases]
    .sort((a, b) => {
      const aVal = sort === "artist" ? a.sort_name : a.title
      const bVal = sort === "artist" ? b.sort_name : b.title
      return aVal.localeCompare(bVal)
    })
    .filter((release) => {
      const sortField = sort === "artist" ? release.sort_name : release.title
      if (letterFilter) {
        if (letterFilter === "0") {
          if (!/^\d/.test(sortField)) return false
        } else {
          if (!sortField.toUpperCase().startsWith(letterFilter)) return false
        }
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        if (
          !release.artist.toLowerCase().includes(q) &&
          !release.title.toLowerCase().includes(q)
        ) {
          return false
        }
      }
      return true
    })

  async function handleNext() {
    optimisticNext()
    const res = await fetch(`/api/queue/${username}/next`, { method: "POST" })
    if (!res.ok) {
      const data = await res.json()
      console.error("Next album failed:", data)
    }
  }

  async function handleRemove(id: string) {
    optimisticRemove(id)
    const res = await fetch(`/api/queue/${username}?id=${id}`, {
      method: "DELETE",
    })
    if (!res.ok) {
      const data = await res.json()
      console.error("Remove failed:", data)
    }
  }

  return (
    <div className="relative">
      <header className="sticky top-0 bg-white h-[3em] z-10">
        <h1>Stacked Wax</h1>
      </header>
      <div className="md:flex justify-center">
        <div className="queue md:w-[40vw] md:sticky top-[3em] md:h-[calc(100vh-3em)] flex flex-col py-3 px-10 text-center">
          {nowPlaying && (
            <div className="flex-1 min-h-0 flex flex-col items-center mb-3">
              <h2 className="text-xl font-bold mb-3">Now Playing</h2>
              <div className="flex-1 min-h-0 flex items-center justify-center w-full">
                <Image
                  src={nowPlaying.release_data.cover_image}
                  alt={`${nowPlaying.release_data.title} cover`}
                  width={600}
                  height={600}
                  className="object-contain rounded-md max-h-full max-w-full sm:w-full sm:h-auto"
                />
              </div>
              <p className="title-artist">
                {`${nowPlaying.release_data.title} - ${nowPlaying.release_data.artist}`}
              </p>
              <p className="tag folder">{nowPlaying?.folder_name}</p>
              {isOwner && (
                <button
                  type="button"
                  className="border-1 rounded-sm p-1 px-2 text-center mt-2"
                  onClick={handleNext}
                >
                  Next Album
                </button>
              )}
            </div>
          )}
          <div className="next-up mb-3 text-left">
            <h2 className="text-l font-bold mb-3">Up Next</h2>
            <ol className="upNext flex justify-center">
              {upNext.length > 0 ? (
                upNext.map((item) => (
                  <li key={item.id} className="w-1/2 flex">
                    <Image
                      src={item.release_data.cover_image}
                      alt={`${item.release_data.title} cover`}
                      width={200}
                      height={200}
                      className="h-full object-cover aspect-square w-1/3 rounded-md"
                    />
                    <div className="details ms-3">
                      <p className="title-artist">
                        {item.release_data.title} - {item.release_data.artist}
                      </p>
                      <p className="tag folder">{item.folder_name}</p>
                      {isOwner && (
                        <button
                          type="button"
                          className="border-1 rounded-sm p-1 px-2 text-center mt-2"
                          onClick={() => handleRemove(item.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </li>
                ))
              ) : (
                <li>No Items in Queue</li>
              )}
            </ol>
          </div>
        </div>
        <div className="md:w-[60vw]">
          <div className="album-filters mb-4 sticky top-[3em] bg-white pb-1 z-10">
            <div className="flex items-center justify-between">
              <input
                type="search"
                placeholder="Search collection..."
                className="border p-2 rounded-lg mb-4 md:w-1/3"
                id="collection-search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setLetterFilter(null)
                }}
              />
              <div className="flex mb-4">
                <button
                  className="border rounded mx-1 py-1 px-4 cursor-pointer bg-white"
                  type="button"
                  onClick={() => {
                    setSort("artist")
                    setLetterFilter(null)
                  }}
                >
                  Artist
                </button>
                <button
                  className="border rounded mx-1 py-1 px-4 cursor-pointer bg-white"
                  type="button"
                  onClick={() => {
                    setSort("title")
                    setLetterFilter(null)
                  }}
                >
                  Title
                </button>
              </div>
            </div>
            <ol className="mb-1 flex items-stretch justify-evenly w-full">
              {letters.map((letter) => (
                <li className="block w-auto md:flex-1 md:mx-1" key={letter}>
                  <button
                    type="button"
                    className="cursor-pointer bg-white border-1 rounded-sm w-full"
                    onClick={() => {
                      setSearchQuery("")
                      setLetterFilter(letterFilter === letter ? null : letter)
                    }}
                  >
                    {letter}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <CollectionList
            releases={filteredReleases}
            username={username}
            queuedIds={queuedIds}
            onSelect={setSelectedRelease}
          />
        </div>
      </div>
      {selectedRelease && (
        <dialog
          id="album-dialog"
          open
          className="w-svw h-svh fixed top-0 bg-neutral-100/50 z-20"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRelease(null)
          }}
          onKeyUp={(e) => {
            if (e.target === e.currentTarget) setSelectedRelease(null)
          }}
        >
          <div className="bg-white visible absolute w-1/2 left-1/2 top-1/2 -translate-1/2 p-6 border-1 rounded flex">
            <button
              type="button"
              className="absolute top-3 right-3"
              onClick={() => setSelectedRelease(null)}
            >
              ✕
            </button>
            <div className="w-1/2">
              {selectedRelease.cover_image && (
                <Image
                  src={selectedRelease.cover_image}
                  alt={`${selectedRelease.title} cover`}
                  width={600}
                  height={600}
                  className="object-contain rounded-md max-h-full max-w-full sm:w-full sm:h-auto"
                />
              )}
            </div>
            <div className="details w-1/2 ps-5 overflow-y-auto">
              <h2 className="text-xl ">{selectedRelease.title}</h2>
              <p>{selectedRelease.artist}</p>
              <p>{selectedRelease.year}</p>
              {detailLoading ? (
                <p className="mt-3">Loading tracklist…</p>
              ) : (
                <ol className="mt-3 list-decimal list-inside">
                  {tracklist.map((track, i) => (
                    <li key={`${track.position}-${i}`}>
                      {track.title}
                      {track.duration && ` (${track.duration})`}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  )
}
