"use client"
import Image from "next/image"
import { type JSX, use, useState } from "react"
import { useCollection } from "@/app/lib/useCollection"
import { useCurrentUser } from "@/app/lib/useCurrentUser"
import { useQueue } from "@/app/lib/useQueue"
import CollectionList from "../components/CollectionList"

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
    <div className="">
      <header className="sticky top-0 z-10 bg-white h-[3em]">
        <h1>Discogs Collection</h1>
        {loading && <p>Loading...</p>}
        {error && <p>Error: {error}</p>}
        {<p> {releases?.length} albums</p>}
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
          <div className="album-filters mb-4 sticky top-[3em] z-10 bg-white pb-1">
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
          />
        </div>
      </div>
    </div>
  )
}
