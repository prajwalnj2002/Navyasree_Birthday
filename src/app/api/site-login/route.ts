import { NextRequest, NextResponse } from "next/server";
import {
  createSiteSession,
  SITE_SESSION_COOKIE,
  SITE_SESSION_MAX_AGE,
  verifySitePassword,
} from "@/lib/siteAuth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const password = typeof body?.password === "string" ? body.password : "";

    if (!password || password.length > 256 || !verifySitePassword(password)) {
      return NextResponse.json(
        { error: "Incorrect password. Please try again." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set({
      name: SITE_SESSION_COOKIE,
      value: createSiteSession(),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SITE_SESSION_MAX_AGE,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in. Please try again." },
      { status: 500 },
    );
  }
}
