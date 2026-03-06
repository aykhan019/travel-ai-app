import {create} from 'zustand';

interface UserProfile {
  name: string;
  email: string;
  homeCity: string;
  preferences: string[];
}

interface AuthState {
  isLoggedIn: boolean;
  profile: UserProfile;

  login: (email: string, _password: string) => void;
  signup: (name: string, email: string, _password: string) => void;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
}

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  email: '',
  homeCity: '',
  preferences: [],
};

const useAuthStore = create<AuthState>(set => ({
  isLoggedIn: false,
  profile: DEFAULT_PROFILE,

  login: (email: string, _password: string) =>
    set(state => ({
      isLoggedIn: true,
      profile: {...state.profile, email},
    })),

  signup: (name: string, email: string, _password: string) =>
    set({
      isLoggedIn: true,
      profile: {...DEFAULT_PROFILE, name, email},
    }),

  logout: () =>
    set({isLoggedIn: false, profile: DEFAULT_PROFILE}),

  updateProfile: (updates: Partial<UserProfile>) =>
    set(state => ({
      profile: {...state.profile, ...updates},
    })),
}));

export default useAuthStore;
