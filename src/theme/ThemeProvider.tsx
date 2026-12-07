import type { CSSProperties, HTMLAttributes } from "react";
import { createTheme, type ThemeOverrides, type ThemeVars } from "./tokens";

export interface ThemeProviderProps extends HTMLAttributes<HTMLDivElement> {
  /** Token overrides or a pre-built variable map from createTheme(). */
  theme?: ThemeOverrides | ThemeVars;
}

/** Scopes theme variables to a subtree. Server-component safe (no hooks). */
export function ThemeProvider({ theme, style, className, ...rest }: ThemeProviderProps) {
  const vars = theme && Object.keys(theme).some((k) => k.startsWith("--"))
    ? (theme as ThemeVars)
    : createTheme(theme as ThemeOverrides);
  return <div {...rest} className={["tenag-theme", className].filter(Boolean).join(" ")} style={{ ...vars, ...style } as CSSProperties} />;
}
