import { StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "../theme";

type MetricProps = {
  label: string;
  value: string;
  tone?: "positive" | "negative" | "neutral" | "gold";
};

export function Metric({ label, value, tone = "neutral" }: MetricProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, toneStyles[tone]]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: "uppercase"
  },
  value: {
    ...typography.display,
    color: colors.textPrimary
  }
});

const toneStyles = StyleSheet.create({
  positive: { color: colors.green },
  negative: { color: colors.redMuted },
  neutral: { color: colors.textPrimary },
  gold: { color: colors.goldBright }
});
