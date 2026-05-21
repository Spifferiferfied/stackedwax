import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params

  const sessionUsername = request.cookies.get("session_username")?.value
  if (sessionUsername !== username) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Find the now-playing item (position 0)
  const { data: nowPlaying, error: fetchError } = await supabase
    .from("queue_items")
    .select("id")
    .eq("username", username)
    .eq("position", 0)
    .single()

  if (fetchError || !nowPlaying) {
    return NextResponse.json({ error: "Queue is empty" }, { status: 404 })
  }

  const { error: deleteError } = await supabase
    .from("queue_items")
    .delete()
    .eq("id", nowPlaying.id)

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 })
  }

  // Shift remaining items down
  const { data: remaining } = await supabase
    .from("queue_items")
    .select("id")
    .eq("username", username)
    .order("position", { ascending: true })

  if (remaining) {
    for (let i = 0; i < remaining.length; i++) {
      await supabase
        .from("queue_items")
        .update({ position: i })
        .eq("id", remaining[i].id)
    }
  }

  return NextResponse.json({ success: true })
}
