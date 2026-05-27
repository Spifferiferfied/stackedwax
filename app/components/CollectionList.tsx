import type { JSX } from "react"
import type { Release } from "../types"
import CollectionAlbum from "./CollectionAlbum"

interface CollectionListProps {
  releases: Release[]
  username: string
  queuedIds: Set<number>
  onSelect: (release: Release) => void
}

export default function CollectionList({
  releases,
  username,
  queuedIds,
  onSelect,
}: CollectionListProps): JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-5 lg:grid-cols-5">
      {releases.map((release) => (
        <CollectionAlbum
          release={release}
          username={username}
          queuedIds={queuedIds}
          onSelect={onSelect}
          key={release.id}
        />
      ))}
    </div>
  )
}
