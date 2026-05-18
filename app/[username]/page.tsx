"use client"
import Image from "next/image"
import { use } from "react"
import { useCollection } from "@/app/lib/useCollection"
import { useQueue } from "@/app/lib/useQueue"
import CollectionList from "../components/CollectionList"

export default function UserPage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = use(params)
  const { releases, loading, error } = useCollection(username)
  const { queue } = useQueue(username)

  const nowPlaying = queue[0] ?? null
  const upNext = queue.slice(1, 3)

  return (
    <div className="">
      <header className="sticky top-0 z-10 bg-white h-[3em]">
        <h1>Discogs Collection</h1>
        {loading && <p>Loading...</p>}
        {error && <p>Error: {error}</p>}
        {<p> {releases?.length} albums</p>}
      </header>
      <div className="flex justify-center">
        <div className="queue sm:w-[40vw] sticky top-[3em] sm:h-[calc(100vh-3em)] flex flex-col py-3 px-10 text-center">
          <div className="flex-1 min-h-0 flex flex-col items-center mb-3">
            <h2 className="text-xl font-bold mb-3">Now Playing</h2>
            {nowPlaying ? (
              <Image
                src={nowPlaying.release_data.cover_image}
                alt={`${nowPlaying.release_data.title} cover`}
                width={600}
                height={600}
                className="object-cover rounded-md sm:max-h-full sm:max-w-full aspect-square sm:w-full w-auto"
              />
            ) : (
              "No Album"
            )}
            <p className="title-artist">
              {nowPlaying
                ? `${nowPlaying.release_data.title} - ${nowPlaying.release_data.artist}`
                : "Album Title - Artist"}
            </p>
            <p className="tag folder">
              {nowPlaying?.folder_name ?? "Folder Name"}
            </p>
          </div>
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
                    </div>
                  </li>
                ))
              ) : (
                <li>No Items in Queue</li>
              )}
            </ol>
          </div>
        </div>
        <div className="sm:w-[60vw]">
          <CollectionList releases={releases} username={username} />
        </div>
      </div>
    </div>
  )
}
