"use client";

import { createContext, useContext } from "react";
import type { Interaction } from "./interaction";
import { defaultLocale, type ResolvedGridLocale } from "./locale";

export const GridContext = createContext<Interaction<any> | null>(null);
export const useGridCtx = () => useContext(GridContext);

/** The grid's merged locale, for column and cell renderers that receive no props from the grid. */
export const GridLocaleContext = createContext<ResolvedGridLocale>(defaultLocale);
export const useGridLocale = () => useContext(GridLocaleContext);
