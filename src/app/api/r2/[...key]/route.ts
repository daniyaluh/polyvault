import { NextRequest, NextResponse } from "next/server";
import { r2Client } from "@/lib/r2/client";
import { GetObjectCommand } from "@aws-sdk/client-s3";

const BUCKET = process.env.R2_BUCKET_NAME!;

// Cache images in the browser for 1 hour
const CACHE_SECONDS = 3600;

/**
 * GET /api/r2/assets/previews/image.jpg
 * Streams the file from R2 to the browser with proper content-type and caching.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const { key } = await params;
  const objectKey = key.join("/");

  // Basic validation — only allow expected prefixes
  if (!objectKey.startsWith("assets/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const command = new GetObjectCommand({ Bucket: BUCKET, Key: objectKey });
    const response = await r2Client.send(command);

    const headers = new Headers();
    if (response.ContentType) headers.set("Content-Type", response.ContentType);
    if (response.ContentLength) headers.set("Content-Length", response.ContentLength.toString());
    headers.set("Cache-Control", `public, max-age=${CACHE_SECONDS}, immutable`);

    return new NextResponse(response.Body as ReadableStream, {
      status: 200,
      headers,
    });
  } catch (err: unknown) {
    const code = (err as { name?: string })?.name;
    if (code === "NoSuchKey") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
