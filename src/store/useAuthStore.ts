import {create} from 'zustand';
import {Linking} from 'react-native';
import {supabase} from '../lib/supabase';
import type {Session, User} from '@supabase/supabase-js';

export interface UserProfile {
  name: string;
  email: string;
  handle: string;
  homeCity: string;
  preferences: string[];
}

interface AuthState {
  session: Session | null;
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  profile: UserProfile;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  signup: (
    fullName: string,
    email: string,
    password: string,
    handle: string,
  ) => Promise<void>;
  signInWithProvider: (provider: 'apple' | 'google') => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => () => void;
  hydrateSession: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  clearError: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  email: '',
  handle: '',
  homeCity: '',
  preferences: [],
};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timed out')), ms),
    ),
  ]);
}

async function fetchProfile(userId: string): Promise<UserProfile> {
  try {
    const {data} = await withTimeout(
      supabase
        .from('profiles')
        .select('full_name, email, handle')
        .eq('id', userId)
        .single(),
      5000,
    );

    if (!data) return DEFAULT_PROFILE;

    return {
      name: data.full_name ?? '',
      email: data.email ?? '',
      handle: data.handle ?? '',
      homeCity: '',
      preferences: [],
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

let _skipNextAuthChange = false;

const useAuthStore = create<AuthState>((set, _get) => ({
  session: null,
  user: null,
  isLoggedIn: false,
  isLoading: true,
  isHydrated: false,
  profile: DEFAULT_PROFILE,
  error: null,

  login: async (email, password) => {
    const {data, error} = await withTimeout(
      supabase.auth.signInWithPassword({email, password}),
      10000,
    );

    if (error) throw new Error(error.message);

    _skipNextAuthChange = true;

    const profile = data.user
      ? await fetchProfile(data.user.id)
      : DEFAULT_PROFILE;

    set({
      session: data.session,
      user: data.user,
      isLoggedIn: true,
      profile: {...profile, email},
    });
  },

  signup: async (fullName, email, password, handle) => {
    const {data, error} = await withTimeout(
      supabase.auth.signUp({
        email,
        password,
        options: {data: {full_name: fullName, handle}},
      }),
      10000,
    );

    if (error) throw new Error(error.message);

    if (!data.user) throw new Error('Signup failed — no user returned.');

    _skipNextAuthChange = true;

    const profile: UserProfile = {
      name: fullName, email, handle, homeCity: '', preferences: [],
    };

    set({
      session: data.session,
      user: data.user,
      isLoggedIn: true,
      profile,
    });

    supabase.from('profiles').insert({
      id: data.user.id,
      email,
      full_name: fullName,
      handle,
    }).then(() => {});
  },

  signInWithProvider: async provider => {
    const {data, error} = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: 'travelai://auth/callback',
        skipBrowserRedirect: true,
      },
    });

    if (error) throw new Error(error.message);

    if (data.url) {
      await Linking.openURL(data.url);
    }
  },

  logout: async () => {
    _skipNextAuthChange = true;
    await supabase.auth.signOut().catch(() => {});
    set({
      session: null,
      user: null,
      isLoggedIn: false,
      profile: DEFAULT_PROFILE,
      error: null,
    });
  },

  hydrateSession: async () => {
    try {
      const {data: {session}} = await withTimeout(
        supabase.auth.getSession(),
        5000,
      );

      if (session?.user) {
        const profile = await fetchProfile(session.user.id);
        set({
          session,
          user: session.user,
          isLoggedIn: true,
          isLoading: false,
          isHydrated: true,
          profile: {...profile, email: session.user.email ?? profile.email},
        });
      } else {
        set({isLoading: false, isHydrated: true});
      }
    } catch {
      set({isLoading: false, isHydrated: true});
    }
  },

  initialize: () => {
    const timeoutId = setTimeout(() => {
      set(state =>
        state.isLoading ? {isLoading: false, isHydrated: true} : state,
      );
    }, 5000);

    supabase.auth.getSession().then(async ({data: {session}}) => {
      clearTimeout(timeoutId);
      if (session?.user) {
        const profile = await fetchProfile(session.user.id);
        set({
          session,
          user: session.user,
          isLoggedIn: true,
          isLoading: false,
          isHydrated: true,
          profile: {...profile, email: session.user.email ?? profile.email},
        });
      } else {
        set({isLoading: false, isHydrated: true});
      }
    }).catch(() => {
      clearTimeout(timeoutId);
      set({isLoading: false, isHydrated: true});
    });

    const {
      data: {subscription},
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (_skipNextAuthChange) {
        _skipNextAuthChange = false;
        return;
      }

      if (session?.user) {
        const profile = await fetchProfile(session.user.id);
        set({
          session,
          user: session.user,
          isLoggedIn: true,
          isLoading: false,
          profile: {...profile, email: session.user.email ?? profile.email},
        });
      } else {
        set({
          session: null,
          user: null,
          isLoggedIn: false,
          isLoading: false,
          profile: DEFAULT_PROFILE,
        });
      }
    });

    return () => {
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  },

  updateProfile: updates =>
    set(state => ({
      profile: {...state.profile, ...updates},
    })),

  clearError: () => set({error: null}),
}));

export default useAuthStore;
