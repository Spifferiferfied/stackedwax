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
    <div className="border p-4 rounded-lg relative">
      <button
        type="button"
        className="text-left flex flex-col"
        onClick={() => onSelect(release)}
      >
        {release.cover_image ? (
          <Image
            src={release.cover_image}
            alt={`${release.title} cover`}
            width={600}
            height={600}
            className="mb-2 w-100 anchor/album-cover"
          />
        ) : (
          <div className="mb-2 h-10 w-full flex items-center justify-center">
            <span className="text-gray-500">No Image</span>
          </div>
        )}
        <div className="details">
          <h2 className="text-lg/tight font-semibold mb-1">{release.title}</h2>
          <p className="text-sm text-brand-fg/80">{release.artist}</p>
          <p className="text-xs text-brand-fg/70 pb-2">{release.year}</p>
        </div>
      </button>
      <button
        className={`border-1 border-brand-fg ${inQueue && "opacity-50"} rounded-full p-1 px-2 text-center anchored/album-cover bottom-anchor-bottom-2 right-anchor-right-2 h-10 w-10 bg-brand-fg/30`}
        type="button"
        onClick={addToQueue}
        disabled={inQueue}
      >
        {inQueue ? (
          <svg
            id="Layer_1"
            xmlns="http://www.w3.org/2000/svg"
            version="1.1"
            viewBox="0 0 14.59 10.56"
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
        ) : (
          <svg
            id="Layer_1"
            xmlns="http://www.w3.org/2000/svg"
            version="1.1"
            viewBox="0 0 14.5 11"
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
        )}
      </button>
    </div>
  )
}
