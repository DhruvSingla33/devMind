import React from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ModelsHomeScreen from '../screens/models/ModelsHomeScreen';
import ModelViewerScreen from '../screens/models/ModelViewerScreen';
import BlogListScreen from '../screens/public/blog/BlogListScreen';
import BlogPostScreen from '../screens/public/blog/BlogPostScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ResetOtpScreen from '../screens/auth/ResetOtpScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import { useHeaderOptions } from './headerOptions';

const Stack = createNativeStackNavigator();

// Logged-out users get the landing page, the interactive model viewer, and the
// full email/password + OTP auth screens (Login / Signup / forgot-password
// flow). The landing page's "Log in"/"Sign up" buttons navigate into these.
export default function AuthStack() {
  const headerOptions = useHeaderOptions();
  return (
    <Stack.Navigator initialRouteName="Models" screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="Models" component={ModelsHomeScreen} options={{ title: 'Aarambh' }} />
      <Stack.Screen name="ModelViewer" component={ModelViewerScreen} />
      {/* Notes (in-app study notes) — reachable for logged-out visitors too. */}
      <Stack.Screen name="Blog" component={BlogListScreen} options={{ headerShown: Platform.OS !== 'web', title: 'Notes' }} />
      <Stack.Screen name="BlogPost" component={BlogPostScreen} options={{ headerShown: Platform.OS !== 'web', title: 'Notes' }} />
      <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Log in' }} />
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: 'Sign up' }} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Forgot password' }} />
      <Stack.Screen name="ResetOtp" component={ResetOtpScreen} options={{ title: 'Verify OTP' }} />
      <Stack.Screen name="ResetPasswordOtp" component={ResetPasswordScreen} options={{ title: 'Reset password' }} />
      <Stack.Screen name="Otp" component={OtpScreen} options={{ title: 'OTP login' }} />
    </Stack.Navigator>
  );
}
