"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { PackageId } from "@/config/packages";

export type VersionId = "a" | "b";

/** What the buyer has heard and picked on /pregled: shared by the player, the packages, the buy bar and the question. */
interface Choice {
  version: VersionId;
  setVersion: (v: VersionId) => void;
  /** Whether there are two versions to choose from. */
  two: boolean;
  pkg: PackageId;
  setPkg: (p: PackageId) => void;
  /** Play was tapped. */
  heard: boolean;
  setHeard: () => void;
  /** A version was heard to its end. */
  finished: boolean;
  setFinished: () => void;
}

const Ctx = createContext<Choice | null>(null);

export function ChoiceProvider({ two, version: v0, pkg: p0, children }: { two: boolean; version: VersionId; pkg: PackageId; children: ReactNode }) {
  const [version, setVersion] = useState<VersionId>(v0);
  const [pkg, setPkg] = useState<PackageId>(p0);
  const [heard, setHeard] = useState(false);
  const [finished, setFinished] = useState(false);
  return (
    <Ctx value={{ version, setVersion, two, pkg, setPkg, heard, setHeard: () => setHeard(true), finished, setFinished: () => setFinished(true) }}>{children}</Ctx>
  );
}

export function useChoice() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useChoice outside ChoiceProvider");
  return c;
}
