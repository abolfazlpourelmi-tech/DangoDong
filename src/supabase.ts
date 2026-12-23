import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

// The downloadable demo is an offline iframe, with no configured backend.
export const isLocalWebPreview = Platform.OS === 'web' && typeof window !== 'undefined' && (
  ['localhost', '127.0.0.1'].includes(window.location.hostname)
  || (!isSupabaseConfigured && ['file:', 'about:'].includes(window.location.protocol))
);

export const supabase = isSupabaseConfigured && !isLocalWebPreview
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
