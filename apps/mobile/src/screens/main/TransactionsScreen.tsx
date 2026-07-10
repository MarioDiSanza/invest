import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { Transaction } from "../../api/types";
import { useApi } from "../../context/AuthContext";
import type { MainStackParamList, MainTabParamList } from "../../navigation/types";
import { colors, spacing, typography } from "../../theme";
import { Screen } from "../../components/Screen";

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, "Transactions">, NativeStackScreenProps<MainStackParamList>>;

export function TransactionsScreen({ navigation }: Props) {
  const api = useApi();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const grouped = useMemo(() => transactions, [transactions]);

  const load = useCallback(
    async (next?: string | null, replace = false) => {
      const response = await api.get<{ transactions: Transaction[]; nextCursor: string | null }>(`/finance/transactions?limit=30${next ? `&cursor=${encodeURIComponent(next)}` : ""}`);
      setTransactions((current) => (replace ? response.transactions : [...current, ...response.transactions]));
      setCursor(response.nextCursor);
    },
    [api]
  );

  async function refresh() {
    setRefreshing(true);
    await api.post("/plaid/sync");
    await load(null, true);
    setRefreshing(false);
  }

  useEffect(() => {
    load(null, true).catch(() => undefined);
  }, [load]);

  return (
    <Screen>
      <FlatList
        data={grouped}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}
        onEndReached={() => cursor && load(cursor)}
        onEndReachedThreshold={0.4}
        renderItem={({ item, index }) => {
          const date = new Date(item.postedDate).toDateString();
          const previousDate = index > 0 ? new Date(grouped[index - 1].postedDate).toDateString() : null;
          return (
            <View>
              {date !== previousDate ? <Text style={styles.date}>{date}</Text> : null}
              <Pressable style={styles.row} onPress={() => navigation.navigate("TransactionDetail", { transactionId: item.id })}>
                <View>
                  <Text style={styles.merchant}>{item.merchantName ?? item.description}</Text>
                  <Text style={styles.caption}>{item.category?.name ?? item.plaidCategory ?? "Uncategorized"}</Text>
                </View>
                <Text style={[styles.amount, item.direction === "inflow" ? styles.positive : styles.negative]}>
                  {item.direction === "inflow" ? "+" : "-"}${Number(item.amount).toFixed(2)}
                </Text>
              </Pressable>
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  date: {
    ...typography.caption,
    color: colors.goldBright,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: "uppercase"
  },
  row: {
    minHeight: 62,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  merchant: {
    ...typography.body,
    color: colors.textPrimary
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary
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
