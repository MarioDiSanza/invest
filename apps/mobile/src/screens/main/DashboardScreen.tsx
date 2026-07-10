import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { FinanceCard } from "../../components/FinanceCard";
import { Metric } from "../../components/Metric";
import { Screen } from "../../components/Screen";
import { useApi } from "../../context/AuthContext";
import type { Dashboard } from "../../api/types";
import type { MainStackParamList, MainTabParamList } from "../../navigation/types";
import { colors, radii, spacing, typography } from "../../theme";

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, "Dashboard">, NativeStackScreenProps<MainStackParamList>>;

export function DashboardScreen({ navigation }: Props) {
  const api = useApi();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const response = await api.get<Dashboard>("/finance/dashboard");
    setDashboard(response);
  }, [api]);

  async function refresh() {
    setRefreshing(true);
    await api.post("/plaid/sync");
    await load();
    setRefreshing(false);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  return (
    <Screen>
      <FlatList
        data={dashboard?.recentTransactions ?? []}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}
        ListHeaderComponent={
          <View style={styles.stack}>
            {dashboard?.needsAttention ? (
              <Pressable style={styles.banner} onPress={() => navigation.navigate("ConnectBank")}>
                <Text style={styles.bannerText}>One or more linked accounts needs attention</Text>
              </Pressable>
            ) : null}
            <FinanceCard>
              <Metric label="Net worth" value={`$${Number(dashboard?.netWorth ?? 0).toLocaleString()}`} tone="gold" />
            </FinanceCard>
            <FinanceCard>
              <Metric label="Safe to spend" value={`$${Number(dashboard?.safeToSpend ?? 0).toLocaleString()}`} tone="positive" />
              <Text style={styles.caption}>Read-only estimate from linked balances.</Text>
            </FinanceCard>
            <Pressable style={styles.button} onPress={() => navigation.navigate("ConnectBank")}>
              <Text style={styles.buttonText}>Connect a bank</Text>
            </Pressable>
            <Text style={styles.sectionTitle}>Recent</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <Pressable style={styles.transactionRow} onPress={() => navigation.navigate("TransactionDetail", { transactionId: item.id })}>
            <View>
              <Text style={styles.merchant}>{item.merchantName ?? item.description}</Text>
              <Text style={styles.caption}>{item.category?.name ?? item.plaidCategory ?? "Uncategorized"}</Text>
            </View>
            <Text style={[styles.amount, item.direction === "inflow" ? styles.positive : styles.negative]}>
              {item.direction === "inflow" ? "+" : "-"}${Number(item.amount).toFixed(2)}
            </Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.lg,
    marginBottom: spacing.lg
  },
  banner: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.redMuted,
    padding: spacing.md,
    backgroundColor: colors.surface
  },
  bannerText: {
    ...typography.body,
    color: colors.redMuted,
    fontWeight: "800"
  },
  button: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  buttonText: {
    ...typography.body,
    color: colors.black,
    fontWeight: "800"
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md
  },
  transactionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  merchant: {
    ...typography.body,
    color: colors.textPrimary
  },
  amount: {
    ...typography.body,
    fontWeight: "800"
  },
  positive: {
    color: colors.green
  },
  negative: {
    color: colors.textPrimary
  }
});
