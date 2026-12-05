import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "studio-brief",
    },
    { status: 200 }
  );
}
