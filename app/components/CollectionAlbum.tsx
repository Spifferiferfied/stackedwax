import Image from "next/image"
import type { JSX } from "react"
import type { Release } from "../types"

interface CollectionAlbumProps {
  release: Release
  username: string
  queuedIds: Set<number>
  onSelect: (release: Release) => void
}

export default function CollectionAlbum({
  release,
  username,
  queuedIds,
  onSelect,
}: CollectionAlbumProps): JSX.Element {
  const inQueue = queuedIds.has(release.id)

  async function addToQueue() {
    await fetch(`/api/queue/${username}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ release, folder_name: null }),
    })
  }
  return (
    <div className="border p-4 rounded-lg relative flex flex-col">
      {release.cover_image ? (
        <Image
          src={release.cover_image}
          alt={`${release.title} cover`}
          width={600}
          height={600}
          className="mb-2 w-100"
        />
      ) : (
        <div className="mb-2 h-10 w-full bg-gray-200 flex items-center justify-center">
          <span className="text-gray-500">No Image</span>
        </div>
      )}
      <div className="details">
        <h2 className="text-lg font-semibold">{release.title}</h2>
        <p className="text-sm text-gray-600">{release.artist}</p>
        <p className="text-xs text-gray-500 pb-2">{release.year}</p>
      </div>
      <button
        type="button"
        className="border-1 rounded py-1 px-2 text-center mt-auto mb-2"
        onClick={() => onSelect(release)}
      >
        Album Details
      </button>
      <button
        className="border-1 rounded-sm p-1 px-2 text-center"
        type="button"
        onClick={addToQueue}
        disabled={inQueue}
      >
        {inQueue ? "In Queue" : "Add to Queue"}
      </button>
    </div>
  )
}
