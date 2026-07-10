export const colors = {
  background: "#050607",
  surface: "#0C0F0E",
  surfaceElevated: "#111615",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(198, 161, 91, 0.38)",
  gold: "#C6A15B",
  goldBright: "#E0BE73",
  green: "#00C076",
  greenMuted: "#1F8F63",
  redMuted: "#D65B5B",
  textPrimary: "#F4F2EA",
  textSecondary: "#A7AAA2",
  textMuted: "#6F746C",
  black: "#000000"
} as const;

export const typography = {
  fontFamily: "Inter, SF Pro Display, System",
  display: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "800" as const
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700" as const
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500" as const
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600" as const
  }
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 12,
  pill: 999
} as const;

export const shadows = {
  card: {
    shadowColor: colors.black,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4
  }
} as const;
