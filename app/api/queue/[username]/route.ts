import { type NextRequest, NextResponse } from "next/server"
import type { Release } from "@/app/types"
import { supabase } from "@/lib/supabase"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params

  let body: { release: Release; folder_name: string | null }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const { release, folder_name } = body

  if (!release) {
    return NextResponse.json({ error: "release is required" }, { status: 400 })
  }

  // Find the current max position so we can append to the end
  const { data: existing } = await supabase
    .from("queue_items")
    .select("position")
    .eq("username", username)
    .order("position", { ascending: false })
    .limit(1)
    .single()

  const nextPosition = existing ? existing.position + 1 : 0

  const { error } = await supabase.from("queue_items").insert({
    username,
    queue_id: crypto.randomUUID(),
    release_data: release,
    folder_name: folder_name ?? null,
    position: nextPosition,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true }, { status: 201 })
}
