import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ModelsHomeScreen from '../screens/models/ModelsHomeScreen';
import ModelViewerScreen from '../screens/models/ModelViewerScreen';
import { useHeaderOptions } from './headerOptions';

const Stack = createNativeStackNavigator();

// Logged-out users only get the landing page and the interactive model
// viewer. Sign-in happens from the landing page's own auth modal.
export default function AuthStack() {
  const headerOptions = useHeaderOptions();
  return (
    <Stack.Navigator initialRouteName="Models" screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="Models" component={ModelsHomeScreen} options={{ title: 'Aarambh' }} />
      <Stack.Screen name="ModelViewer" component={ModelViewerScreen} />
    </Stack.Navigator>
  );
}
