import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import apiClient from '../api/client';

const VISITOR_KEY = 'aarambh_visitor_id';

// A stable per-browser/device id so repeat visits from the same client count as
// one visitor. Persisted in AsyncStorage (localStorage on web).
async function getVisitorId() {
  try {
    let id = await AsyncStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = Crypto.randomUUID();
      await AsyncStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch (e) {
    return null;
  }
}

/**
 * Fire-and-forget visit ping. apiClient's request interceptor attaches the
 * Bearer token when the user is logged in, so the backend records an anonymous
 * visit for logged-out users and marks the visitor "converted" once they
 * authenticate. Never throws — analytics must not break the app.
 */
export async function trackVisit() {
  try {
    const visitorId = await getVisitorId();
    if (!visitorId) return;
    const path =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location?.pathname || '/'
        : 'app';
    await apiClient.post('/track/visit', { visitorId, path });
  } catch (e) {
    // ignore
  }
}
