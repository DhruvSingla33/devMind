import React from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AdminStack from './AdminStack';
import ModelsHomeScreen from '../screens/models/ModelsHomeScreen';
import ModelViewerScreen from '../screens/models/ModelViewerScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import BlogListScreen from '../screens/public/blog/BlogListScreen';
import BlogPostScreen from '../screens/public/blog/BlogPostScreen';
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
      {/* Dedicated account screen, opened from the nav avatar. Header is shown
          here (the rest of the stack hides it) to give a native back button. */}
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, title: 'Profile' }} />
      {/* Notes: in-app study notes. Web uses the page's own PublicHeader; native
          keeps the stack header for a back button. */}
      <Stack.Screen name="Blog" component={BlogListScreen} options={{ headerShown: Platform.OS !== 'web', title: 'Notes' }} />
      <Stack.Screen name="BlogPost" component={BlogPostScreen} options={{ headerShown: Platform.OS !== 'web', title: 'Notes' }} />
      <Stack.Screen name="Admin" component={AdminStack} />
    </Stack.Navigator>
  );
}
