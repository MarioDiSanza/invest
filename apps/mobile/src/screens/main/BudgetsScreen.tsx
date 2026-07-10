import { StyleSheet, Text, View } from "react-native";
import { FinanceCard } from "../../components/FinanceCard";
import { Screen } from "../../components/Screen";
import { colors, radii, spacing, typography } from "../../theme";

const budgets = [
  { name: "Groceries", spent: 360, limit: 500 },
  { name: "Dining", spent: 220, limit: 300 },
  { name: "Transit", spent: 92, limit: 180 }
];

export function BudgetsScreen() {
  return (
    <Screen>
      <View style={styles.stack}>
        {budgets.map((budget) => {
          const progress = Math.min(budget.spent / budget.limit, 1);
          return (
            <FinanceCard key={budget.name}>
              <View style={styles.row}>
                <Text style={styles.name}>{budget.name}</Text>
                <Text style={styles.amount}>${budget.spent} / ${budget.limit}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${progress * 100}%` }]} />
              </View>
            </FinanceCard>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md
  },
  name: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: "800"
  },
  amount: {
    ...typography.caption,
    color: colors.textSecondary
  },
  track: {
    height: 8,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    overflow: "hidden"
  },
  fill: {
    height: "100%",
    backgroundColor: colors.goldBright
  }
});
