"use client";

import { useCallback, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { EnvRef } from "@/lib/types";

type Fadable = THREE.Material & { color: THREE.Color };

/** Register unlit materials so they fade up from black together with the night world. */
export function useWorld(env: EnvRef) {
  const list = useRef<[Fadable, THREE.Color][]>([]);
  useFrame(() => {
    const w = env.current.world;
    for (const [m, base] of list.current) m.color.copy(base).multiplyScalar(w);
  });
  return useCallback(<M extends Fadable>(m: M, hex = "#ffffff") => {
    list.current.push([m, new THREE.Color(hex)]);
    m.color.set("#000000");
    return m;
  }, []);
}