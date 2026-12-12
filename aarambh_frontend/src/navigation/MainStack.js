import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AdminStack from './AdminStack';
import ModelsHomeScreen from '../screens/models/ModelsHomeScreen';
import ModelViewerScreen from '../screens/models/ModelViewerScreen';
import { useTheme } from '../theme/ThemeContext';

const Stack = createNativeStackNavigator();

// Authenticated shell: logged-in users land on the Models home, same as
// logged-out users. The old NEET app (Home/Leaderboard/Aarambh+ tabs,
// Textbooks, Tests, More, Profile) and the Blog were removed from navigation;
// their screen files are still in the repo but nothing routes to them.
// Admin stays reachable at /admin.
export default function MainStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      initialRouteName="Models"
      screenOptions={{
        headerShown: false,
        contentStyle: { flex: 1, width: '100%', backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Models" component={ModelsHomeScreen} options={{ title: 'Aarambh' }} />
      <Stack.Screen name="ModelViewer" component={ModelViewerScreen} />
      <Stack.Screen name="Admin" component={AdminStack} />
    </Stack.Navigator>
  );
}
