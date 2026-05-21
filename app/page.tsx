"use client"
import CollectionList from "./components/CollectionList"
import { useCollection } from "./lib/useCollection"

const USERNAME = "spifferiferfied"

export default function Home() {
  const { releases, loading, error } = useCollection(USERNAME)

  return (
    <div className="">
      <h1>Discogs Collection</h1>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {<p> {releases?.length} albums</p>}
      <CollectionList releases={releases} username={USERNAME} queuedIds={new Set()} />
    </div>
  )
}
