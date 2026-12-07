"use client";

import { createContext, useContext } from "react";
import type { Interaction } from "./interaction";

export const GridContext = createContext<Interaction<any> | null>(null);
export const useGridCtx = () => useContext(GridContext);
