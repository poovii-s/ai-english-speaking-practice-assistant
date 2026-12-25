import { NextResponse } from "next/server";
import { requireUser, unauthorizedResponse } from "@/lib/api/helpers";

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorizedResponse();
  return NextResponse.json({ user });
}
