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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params

  const sessionUsername = request.cookies.get("session_username")?.value
  if (sessionUsername !== username) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 })
  }

  const { error } = await supabase
    .from("queue_items")
    .delete()
    .eq("id", id)
    .eq("username", username)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  await reorderQueue(username)

  return NextResponse.json({ success: true })
}

async function reorderQueue(username: string) {
  const { data: items } = await supabase
    .from("queue_items")
    .select("id")
    .eq("username", username)
    .order("position", { ascending: true })

  if (!items) return

  for (let i = 0; i < items.length; i++) {
    await supabase
      .from("queue_items")
      .update({ position: i })
      .eq("id", items[i].id)
  }
}
