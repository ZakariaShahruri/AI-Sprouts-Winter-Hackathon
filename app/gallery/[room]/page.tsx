import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GalleryRoom } from "@/components/gallery/GalleryRoom";
import { ROOM_ID_PATTERN } from "@/lib/live/gallery-types";

async function Room({ params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  if (!ROOM_ID_PATTERN.test(room)) notFound();
  return <GalleryRoom room={room} />;
}

export default function GalleryPage({
  params,
}: {
  params: Promise<{ room: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <Room params={params} />
    </Suspense>
  );
}
