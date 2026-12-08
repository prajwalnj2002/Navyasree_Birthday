"use client";
import { Component, Suspense, useEffect, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import HostModel, { type HostModelProps } from "./HostModel";

class Boundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function HostCanvas({ running, mobile, onReady, onError, ...model }: HostModelProps & { running: boolean; mobile: boolean; onReady: () => void; onError: () => void }) {
  return (
    <Boundary onError={onError}>
      <Canvas
        frameloop={running ? "always" : "never"}
        dpr={mobile ? [1, 1.5] : [1, 1.8]}
        camera={{ fov: 26, near: 0.05, far: 20, position: [0, 0.6, 3] }}
        gl={{ alpha: true, antialias: !mobile, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onError, { once: true })}
        style={{ pointerEvents: "none" }}
      >
        <ambientLight intensity={1.55} color="#fff2e8" />
        <directionalLight position={[1.5, 2.5, 3]} intensity={1.15} color="#ffe9d2" />
        <directionalLight position={[-2.5, 1.6, -1.5]} intensity={1.6} color="#ff6b7d" />
        <directionalLight position={[2.5, 1.2, -1.5]} intensity={1.2} color="#ffc66b" />
        <Suspense fallback={null}>
          <HostModel {...model} />
          <Ready onReady={onReady} />
          {!mobile && model.framing !== "corner" && <ContactShadows position={[0, 0, 0]} opacity={0.55} scale={1.4} blur={2.2} far={0.5} resolution={256} />}
        </Suspense>
      </Canvas>
    </Boundary>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => { onReady(); }, [onReady]);
  return null;
}
