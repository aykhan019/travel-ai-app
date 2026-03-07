import {create} from 'zustand';
import {
  clearAccessToken,
  getAccessToken,
  loginRequest,
  meRequest,
  saveAccessToken,
  signupRequest,
  updateMeRequest,
} from '../services/auth';

interface UserProfile {
  name: string;
  email: string;
  homeCity: string;
  preferences: string[];
}

interface AuthState {
  isHydrated: boolean;
  isLoggedIn: boolean;
  isLoading: boolean;
  profile: UserProfile;
  accessToken: string | null;

  hydrateSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  email: '',
  homeCity: '',
  preferences: [],
};

const useAuthStore = create<AuthState>(set => ({
  isHydrated: false,
  isLoggedIn: false,
  isLoading: false,
  profile: DEFAULT_PROFILE,
  accessToken: null,

  hydrateSession: async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        set({isHydrated: true, isLoggedIn: false, accessToken: null});
        return;
      }

      const profile = await meRequest(token);
      set({
        isHydrated: true,
        isLoggedIn: true,
        accessToken: token,
        profile: {
          name: profile.name || '',
          email: profile.email || '',
          homeCity: profile.homeCity || '',
          preferences: profile.preferences || [],
        },
      });
    } catch {
      await clearAccessToken();
      set({
        isHydrated: true,
        isLoggedIn: false,
        accessToken: null,
        profile: DEFAULT_PROFILE,
      });
    }
  },

  login: async (email: string, password: string) => {
    set({isLoading: true});
    try {
      const response = await loginRequest(email, password);
      const token = response.session?.access_token;
      if (!token) {
        throw new Error('No access token returned from login');
      }
      await saveAccessToken(token);
      const profile = await meRequest(token);

      set({
        isLoggedIn: true,
        accessToken: token,
        profile: {
          name: profile.name || '',
          email: profile.email || email,
          homeCity: profile.homeCity || '',
          preferences: profile.preferences || [],
        },
      });
    } finally {
      set({isLoading: false});
    }
  },

  signup: async (name: string, email: string, password: string) => {
    set({isLoading: true});
    try {
      const response = await signupRequest(name, email, password);
      const token = response.session?.access_token;
      if (!token) {
        throw new Error('Signup succeeded but no active session was returned');
      }
      await saveAccessToken(token);
      const profile = await meRequest(token);

      set({
        isLoggedIn: true,
        accessToken: token,
        profile: {
          name: profile.name || name,
          email: profile.email || email,
          homeCity: profile.homeCity || '',
          preferences: profile.preferences || [],
        },
      });
    } finally {
      set({isLoading: false});
    }
  },

  logout: async () => {
    await clearAccessToken();
    set({
      isLoggedIn: false,
      accessToken: null,
      profile: DEFAULT_PROFILE,
    });
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    const token = useAuthStore.getState().accessToken;
    if (!token) {
      throw new Error('You are not authenticated');
    }
    set({isLoading: true});
    try {
      const profile = await updateMeRequest(token, updates);
      set({
        profile: {
          name: profile.name || '',
          email: profile.email || '',
          homeCity: profile.homeCity || '',
          preferences: profile.preferences || [],
        },
      });
    } finally {
      set({isLoading: false});
    }
  },
}));

export default useAuthStore;
