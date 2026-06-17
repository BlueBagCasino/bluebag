import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
}

export async function GET(request: NextRequest) {
  const forcedCountry = process.env.MOCK_COUNTRY_CODE;
  if (forcedCountry) {
    return NextResponse.json({ countryCode: forcedCountry.toUpperCase() });
  }

  const ip = getClientIp(request);
  if (!ip || ip === "::1" || ip === "127.0.0.1") {
    return NextResponse.json({ countryCode: "US", source: "development" });
  }

  try {
    const response = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,countryCode`,
      { next: { revalidate: 86400 } },
    );
    const data = (await response.json()) as {
      status?: string;
      countryCode?: string;
    };

    return NextResponse.json({
      countryCode:
        data.status === "success" && data.countryCode
          ? data.countryCode
          : "US",
      source: "ip-api",
    });
  } catch {
    return NextResponse.json({ countryCode: "US", source: "fallback" });
  }
}
