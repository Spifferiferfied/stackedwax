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

  async function addToQueue() {
    await fetch(`/api/queue/${username}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ release: selectedRelease, folder_name: null }),
    })
  }

  return (
    <div className="relative">
      <header className="sticky top-0 bg-brand-bg h-[3em] z-10">
        <h1>Stacked Wax</h1>
      </header>
      <div className="md:flex justify-center">
        <div className="queue md:w-[40vw] md:sticky top-[3em] md:h-[calc(100vh-3em)] flex flex-col py-3 px-10 text-center">
          {nowPlaying && (
            <div className="min-h-0 flex flex-col items-center mb-3 flex-1">
              <h2 className="text-xl font-bold mb-3">Now Playing</h2>
              <div className="min-h-0 items-center justify-center w-full">
                <Image
                  src={nowPlaying.release_data.cover_image}
                  alt={`${nowPlaying.release_data.title} cover`}
                  width={600}
                  height={600}
                  className="object-contain rounded-md max-h-full max-w-full sm:w-full sm:h-auto anchor/now-playing-cover"
                />
                {isOwner && (
                  <button
                    type="button"
                    className="anchored/now-playing-cover bottom-anchor-bottom-4 left-1/2 -translate-x-1/2 border-1 rounded-full line-h p-1 px-2 text-center mt-2 w-1/12 aspect-square block text-brand-fg font-bold bg-brand-fg/30"
                    onClick={handleNext}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-full w-full"
                      viewBox="0 0 24 24"
                      role="img"
                    >
                      <title>Next Album</title>
                      <path d="M0 0h24v24H0z" className="fill-none" />
                      <path
                        d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"
                        className="fill-current"
                      />
                    </svg>
                  </button>
                )}
              </div>
              <p className="title-artist">
                {`${nowPlaying.release_data.title} - ${nowPlaying.release_data.artist}`}
              </p>
              <p className="tag folder">{nowPlaying?.folder_name}</p>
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
          <div className="album-filters mb-4 sticky top-[3em] bg-brand-bg pb-1 z-10">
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
                  className="border rounded mx-1 py-1 px-4 cursor-pointer bg-brand-bg"
                  type="button"
                  onClick={() => {
                    setSort("artist")
                    setLetterFilter(null)
                  }}
                >
                  Artist
                </button>
                <button
                  className="border rounded mx-1 py-1 px-4 cursor-pointer bg-brand-bg"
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
                    className={`cursor-pointer bg-brand-bg border-1 rounded-sm w-full
                      ${
                        letterFilter === letter
                          ? "bg-brand-fg text-brand-bg"
                          : "hover:bg-brand-fg/20"
                      }`}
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
          <div className="bg-brand-bg visible absolute w-1/2 left-1/2 top-1/2 -translate-1/2 p-6 border-1 rounded flex text-brand-fg">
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
            <div className="details w-1/2 ps-5 overflow-y-auto flex flex-col">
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
              <button
                type="button"
                className={`border-1 border-brand-fg ${queuedIds.has(selectedRelease.id) && "opacity-50"} rounded-md p-1 px-2 text-center bg-brand-fg/30 mt-auto`}
                onClick={addToQueue}
                disabled={queuedIds.has(selectedRelease.id)}
              >
                {queuedIds.has(selectedRelease.id) ? (
                  <>
                    In Queue{" "}
                    <svg
                      id="Layer_1"
                      xmlns="http://www.w3.org/2000/svg"
                      version="1.1"
                      viewBox="0 0 14.5 11"
                      className="inline-block h-[1em]"
                    >
                      <title>In Queue</title>
                      <g>
                        <path
                          className="fill-brand-fg"
                          d="M13.75,1.5H.75c-.41,0-.75-.34-.75-.75s.34-.75.75-.75h13c.41,0,.75.34.75.75s-.34.75-.75.75Z"
                        />
                        <path
                          className="fill-brand-fg"
                          d="M13.75,5.5H.75c-.41,0-.75-.34-.75-.75s.34-.75.75-.75h13c.41,0,.75.34.75.75s-.34.75-.75.75Z"
                        />
                        <path
                          className="fill-brand-fg"
                          d="M7.75,9.5H.75c-.41,0-.75-.34-.75-.75s.34-.75.75-.75h7c.41,0,.75.34.75.75s-.34.75-.75.75Z"
                        />
                      </g>
                      <path
                        className="fill-brand-fg"
                        d="M14.37,7.16c-.29-.29-.77-.29-1.06,0l-1.59,1.59-.53-.53c-.29-.29-.77-.29-1.06,0s-.29.77,0,1.06l1.06,1.06c.15.15.34.22.53.22s.38-.07.53-.22l2.12-2.12c.29-.29.29-.77,0-1.06Z"
                      />
                    </svg>
                  </>
                ) : (
                  <>
                    Add to Queue{" "}
                    <svg
                      id="Layer_1"
                      xmlns="http://www.w3.org/2000/svg"
                      version="1.1"
                      viewBox="0 0 14.5 11"
                      className="inline-block h-[1em]"
                    >
                      <title>Add to queue</title>
                      <g>
                        <path
                          className="fill-brand-fg"
                          d="M13.75,1.5H.75c-.41,0-.75-.34-.75-.75s.34-.75.75-.75h13c.41,0,.75.34.75.75s-.34.75-.75.75Z"
                        />
                        <path
                          className="fill-brand-fg"
                          d="M13.75,5.5H.75c-.41,0-.75-.34-.75-.75s.34-.75.75-.75h13c.41,0,.75.34.75.75s-.34.75-.75.75Z"
                        />
                        <path
                          className="fill-brand-fg"
                          d="M7.75,9.5H.75c-.41,0-.75-.34-.75-.75s.34-.75.75-.75h7c.41,0,.75.34.75.75s-.34.75-.75.75Z"
                        />
                      </g>
                      <path
                        className="fill-brand-fg"
                        d="M13.75,8h-.75v-.75c0-.41-.34-.75-.75-.75s-.75.34-.75.75v.75h-.75c-.41,0-.75.34-.75.75s.34.75.75.75h.75v.75c0,.41.34.75.75.75s.75-.34.75-.75v-.75h.75c.41,0,.75-.34.75-.75s-.34-.75-.75-.75Z"
                      />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  )
}
