"use client";

import { useRef, useState, useCallback, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  Environment,
  ContactShadows,
  useGLTF,
  Html,
  useProgress,
} from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssetViewerProps } from "@/types";

// ---------------------------------------------------------------------------
// Loader overlay shown while the .glb streams in
// ---------------------------------------------------------------------------
function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span className="text-xs text-muted-foreground">
          {progress.toFixed(0)}%
        </span>
      </div>
    </Html>
  );
}

// ---------------------------------------------------------------------------
// The actual 3D model
// ---------------------------------------------------------------------------
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} dispose={null} />;
}

// ---------------------------------------------------------------------------
// Scene: lighting + environment + shadows
// ---------------------------------------------------------------------------
function SceneSetup({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 8, 3]} intensity={1.2} castShadow />
      <Environment preset="city" background={false} />
      <ContactShadows
        position={[0, -0.5, 0]}
        opacity={0.35}
        scale={10}
        blur={2.5}
        far={4}
      />
      {children}
    </>
  );
}

// ---------------------------------------------------------------------------
// Public Component: AssetViewer
// ---------------------------------------------------------------------------
// High-performance 3D viewer with auto-rotation, orbit controls,
// and a fullscreen toggle. Lazy-loads the model via Suspense.
// ---------------------------------------------------------------------------
export function AssetViewer({
  modelUrl,
  autoRotate = true,
  enableZoom = true,
  className,
}: AssetViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rotate, setRotate] = useState(autoRotate);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-card",
        isFullscreen ? "fixed inset-0 z-[100] rounded-none" : "aspect-[4/3]",
        className
      )}
    >
      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [0, 1, 3], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <SceneSetup>
          <Suspense fallback={<Loader />}>
            <Model url={modelUrl} />
          </Suspense>
        </SceneSetup>
        <OrbitControls
          autoRotate={rotate}
          autoRotateSpeed={1.5}
          enableZoom={enableZoom}
          enablePan={false}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.8}
        />
      </Canvas>

      {/* Floating toolbar */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-3 right-3 flex items-center gap-1.5"
        >
          <ToolbarButton
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            active={rotate}
            onClick={() => setRotate((r) => !r)}
            tooltip={rotate ? "Stop rotation" : "Auto-rotate"}
          />
          <ToolbarButton
            icon={
              isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )
            }
            onClick={toggleFullscreen}
            tooltip={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          />
        </motion.div>
      </AnimatePresence>

      {/* Subtle gradient vignette */}
      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/5" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tiny toolbar button
// ---------------------------------------------------------------------------
function ToolbarButton({
  icon,
  active,
  onClick,
  tooltip,
}: {
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  tooltip: string;
}) {
  return (
    <button
      onClick={onClick}
      title={tooltip}
      className={cn(
        "glass rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground",
        active && "text-primary"
      )}
    >
      {icon}
    </button>
  );
}
