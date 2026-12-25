import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const PatchVocabSchema = z.object({
  masteryLevel: z.number().int().min(0).max(5).optional(),
  isFavorite: z.boolean().optional(),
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
    const input = PatchVocabSchema.parse(body);

    const db = await getDb();
    const res = await db.query<{ id: string; mastery_level: number; is_favorite: boolean }>(
      `UPDATE saved_vocabulary
       SET mastery_level = COALESCE($1, mastery_level),
           is_favorite = COALESCE($2, is_favorite),
           last_reviewed_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING id, mastery_level, is_favorite`,
      [input.masteryLevel ?? null, input.isFavorite ?? null, id, user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Saved word not found." }, { status: 404 });
    }

    return NextResponse.json({
      id: res.rows[0].id,
      masteryLevel: Number(res.rows[0].mastery_level),
      isFavorite: Boolean(res.rows[0].is_favorite),
    });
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
      "DELETE FROM saved_vocabulary WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Saved word not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
