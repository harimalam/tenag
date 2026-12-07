/** Theme tokens. Keys map 1:1 to `--tenag-*` CSS variables. */
export interface ThemeTokens {
  colorBg: string;
  colorSurface: string;
  colorBorder: string;
  colorText: string;
  colorTextMuted: string;
  colorPrimary: string;
  colorPrimaryContrast: string;
  colorRowHover: string;
  colorRowSelected: string;
  colorRowStripe: string;
  colorFocus: string;
  fontFamily: string;
  fontSize: string;
  radius: string;
  rowHeight: string;
  headerHeight: string;
  cellPaddingX: string;
}

export type ThemeOverrides = Partial<ThemeTokens>;
export type ThemeVars = Record<`--tenag-${string}`, string>;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

/** Convert tokens to a CSS-variable map: `{ colorPrimary: "red" }` -> `{ "--tenag-color-primary": "red" }`. */
export function createTheme(overrides: ThemeOverrides = {}): ThemeVars {
  const vars: ThemeVars = {};
  for (const [key, value] of Object.entries(overrides)) {
    if (value != null) vars[`--tenag-${kebab(key)}`] = value;
  }
  return vars;
}

export const densities = {
  compact: createTheme({ rowHeight: "32px", headerHeight: "34px", fontSize: "12px" }),
  comfortable: createTheme({ rowHeight: "40px", headerHeight: "42px" }),
  spacious: createTheme({ rowHeight: "52px", headerHeight: "52px", fontSize: "14px" }),
} as const;
