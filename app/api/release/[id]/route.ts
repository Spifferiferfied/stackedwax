import { type NextRequest, NextResponse } from "next/server"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const res = await fetch(`https://api.discogs.com/releases/${id}`, {
    headers: {
      "User-Agent": "StackedWax/1.0",
      Authorization: `Discogs key=${process.env.DISCOGS_CONSUMER_KEY}, secret=${process.env.DISCOGS_CONSUMER_SECRET}`,
    },
  })

  if (!res.ok) {
    return NextResponse.json({ error: "Release not found" }, { status: res.status })
  }

  const data = await res.json()

  return NextResponse.json({
    tracklist: data.tracklist.map((t: { position: string; title: string; duration: string }) => ({
      position: t.position,
      title: t.title,
      duration: t.duration,
    })),
  })
}
