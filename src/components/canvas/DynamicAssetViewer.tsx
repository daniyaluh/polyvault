"use client";

import dynamic from "next/dynamic";

function ViewerSkeleton() {
  return (
    <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />
  );
}

const AssetViewer = dynamic(
  () =>
    import("@/components/canvas/AssetViewer").then((m) => ({
      default: m.AssetViewer,
    })),
  { ssr: false, loading: () => <ViewerSkeleton /> }
);

interface DynamicAssetViewerProps {
  modelUrl: string;
}

export function DynamicAssetViewer({ modelUrl }: DynamicAssetViewerProps) {
  return <AssetViewer modelUrl={modelUrl} />;
}
