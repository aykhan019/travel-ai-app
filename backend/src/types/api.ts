import type { ItineraryContract } from "./itinerary";

export interface SelectedPlace {
  id: string;
  name: string;
  coordinates: [number, number]; // [lng, lat]
  address: string;
}

export interface GenerateRequest {
  places: SelectedPlace[];
  city?: string;
  startTime?: string; // "9:00 AM" — defaults to 9 AM
}

export interface GenerateResponse {
  itinerary: ItineraryContract;
  warnings: string[];
}

export interface AuthSignupRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthLoginRequest {
  email: string;
  password: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  homeCity: string;
  preferences: string[];
  createdAt: string;
}

export interface SavedItinerary {
  id: string;
  userId: string;
  title: string;
  city: string;
  itineraryData: ItineraryContract;
  createdAt: string;
}

export interface ApiError {
  error: string;
  details?: string;
}
