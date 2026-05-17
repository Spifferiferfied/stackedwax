import type { JSX } from "react"
import type { Release } from "../types"
import CollectionAlbum from "./CollectionAlbum"

interface CollectionListProps {
  releases: Release[]
}

export default function CollectionList({
  releases,
}: CollectionListProps): JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-5 lg:grid-cols-5">
      {releases.map((release) => (
        <CollectionAlbum release={release} key={release.id} />
      ))}
    </div>
  )
}
