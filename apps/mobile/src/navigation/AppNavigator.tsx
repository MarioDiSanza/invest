import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabs } from "./MainTabs";
import { useAuth } from "../context/AuthContext";
import type { MainStackParamList } from "./types";
import { ConnectBankScreen } from "../screens/main/ConnectBankScreen";
import { TransactionDetailScreen } from "../screens/main/TransactionDetailScreen";
import { colors } from "../theme";

type RootStackParamList = MainStackParamList & {
  Auth: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { token } = useAuth();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.textPrimary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      {token ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="ConnectBank" component={ConnectBankScreen} options={{ headerShown: true, title: "Connect a bank" }} />
          <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} options={{ headerShown: true, title: "Transaction" }} />
        </>
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
}
