import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

function applyPrivateRouteHeaders(request: NextRequest, response: NextResponse) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/w/") ||
    pathname.startsWith("/reveal/") ||
    pathname.startsWith("/dashboard")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

function needsSessionRefresh(pathname: string): boolean {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/create") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/reveal/")
  );
}

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!needsSessionRefresh(pathname) || !hasSupabaseAuthCookie(request)) {
    return applyPrivateRouteHeaders(request, NextResponse.next({ request }));
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return applyPrivateRouteHeaders(
      request,
      NextResponse.next({ request })
    );
  }

  let response = NextResponse.next({
    request,
  });

  try {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options?: CookieOptions;
          }>
        ) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({
            request,
          });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    await supabase.auth.getUser();
  } catch {
    // Gracefully fall through if auth refresh cannot reach Supabase.
  }

  return applyPrivateRouteHeaders(request, response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.svg|apple-icon\\.svg|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|opengraph-image$|twitter-image$|llms\\.txt|llms-full\\.txt|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|txt|xml|webmanifest)$).*)",
  ],
};
