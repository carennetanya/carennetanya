"use client";

import { useCallback, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Env, EnvRef } from "@/lib/types";

type Fadable = THREE.Material & { color: THREE.Color };

/**
 * Register unlit materials so they fade up from black together with the world.
 * `scale` lets a material also follow the time of day (e.g. buildings get lighter in daylight).
 */
export function useWorld(env: EnvRef) {
  const list = useRef<[Fadable, THREE.Color, ((e: Env) => number) | undefined][]>([]);
  useFrame(() => {
    const e = env.current;
    for (const [m, base, f] of list.current) m.color.copy(base).multiplyScalar(e.world * (f ? f(e) : 1));
  });
  return useCallback(<M extends Fadable>(m: M, hex = "#ffffff", scale?: (e: Env) => number) => {
    list.current.push([m, new THREE.Color(hex), scale]);
    m.color.set("#000000");
    return m;
  }, []);
}
