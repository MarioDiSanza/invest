import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { Category, Transaction } from "../../api/types";
import { FinanceCard } from "../../components/FinanceCard";
import { Screen } from "../../components/Screen";
import { useApi } from "../../context/AuthContext";
import type { MainStackParamList } from "../../navigation/types";
import { colors, radii, spacing, typography } from "../../theme";

type Props = NativeStackScreenProps<MainStackParamList, "TransactionDetail">;

export function TransactionDetailScreen({ route, navigation }: Props) {
  const api = useApi();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<{ transactions: Transaction[] }>("/finance/transactions?limit=100"),
      api.get<{ categories: Category[] }>("/finance/categories")
    ])
      .then(([tx, cats]) => {
        setTransaction(tx.transactions.find((item) => item.id === route.params.transactionId) ?? null);
        setCategories(cats.categories);
      })
      .catch(() => undefined);
  }, [api, route.params.transactionId]);

  async function choose(categoryId: string) {
    await api.patch(`/finance/transactions/${route.params.transactionId}/category`, { categoryId });
    navigation.goBack();
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.stack}>
        <FinanceCard>
          <Text style={styles.title}>{transaction?.merchantName ?? transaction?.description ?? "Transaction"}</Text>
          <Text style={styles.amount}>${Number(transaction?.amount ?? 0).toFixed(2)}</Text>
          <Text style={styles.caption}>{transaction?.category?.name ?? transaction?.plaidCategory ?? "Uncategorized"}</Text>
        </FinanceCard>
        <Text style={styles.section}>Category</Text>
        {categories.map((category) => (
          <Pressable key={category.id} style={styles.option} onPress={() => choose(category.id)}>
            <View style={[styles.swatch, { backgroundColor: category.color }]} />
            <Text style={styles.optionText}>{category.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
    paddingBottom: spacing.xxl
  },
  title: {
    ...typography.title,
    color: colors.textPrimary
  },
  amount: {
    ...typography.display,
    color: colors.goldBright,
    marginTop: spacing.sm
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm
  },
  section: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: "800"
  },
  option: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    gap: spacing.md
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6
  },
  optionText: {
    ...typography.body,
    color: colors.textPrimary
  }
});
