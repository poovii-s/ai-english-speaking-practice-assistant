import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const PatchSpeechSchema = z.object({
  isSaved: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;
    const body = await request.json();
    const { isSaved } = PatchSpeechSchema.parse(body);

    const db = await getDb();
    const res = await db.query<{ id: string }>(
      "UPDATE generated_speeches SET is_saved = $1 WHERE id = $2 AND user_id = $3 RETURNING id",
      [isSaved, id, user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Speech not found." }, { status: 404 });
    }

    return NextResponse.json({ id, isSaved });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;
    const db = await getDb();
    const res = await db.query<{ id: string }>(
      "DELETE FROM generated_speeches WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Speech not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
