import Config from 'react-native-config';

export interface SearchSuggestion {
  mapbox_id: string;
  name: string;
  address: string;
}

export interface RetrievedPlace {
  id: string;
  name: string;
  address: string;
  coordinates: [number, number]; // [lng, lat]
}

const SESSION_TOKEN = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export async function suggestPlaces(
  query: string,
  userLocation?: [number, number],
): Promise<SearchSuggestion[]> {
  const token = Config.MAPBOX_PUBLIC_TOKEN;
  if (!token || !query.trim()) {
    return [];
  }

  const encoded = encodeURIComponent(query.trim());
  let url =
    `https://api.mapbox.com/search/searchbox/v1/suggest` +
    `?q=${encoded}` +
    `&access_token=${token}` +
    `&session_token=${SESSION_TOKEN}` +
    `&limit=6` +
    `&language=en` +
    `&types=poi,address`;

  if (userLocation) {
    url += `&proximity=${userLocation[0]},${userLocation[1]}`;
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Search suggest failed: ${response.status}`);
  }

  const data: any = await response.json();

  return (data.suggestions || []).map((s: any) => ({
    mapbox_id: s.mapbox_id,
    name: s.name || s.full_address || '',
    address: s.place_formatted || s.full_address || '',
  }));
}

export async function retrievePlace(
  mapboxId: string,
): Promise<RetrievedPlace> {
  const token = Config.MAPBOX_PUBLIC_TOKEN;
  if (!token) {
    throw new Error('Missing Mapbox token');
  }

  const url =
    `https://api.mapbox.com/search/searchbox/v1/retrieve/${mapboxId}` +
    `?access_token=${token}` +
    `&session_token=${SESSION_TOKEN}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Search retrieve failed: ${response.status}`);
  }

  const data: any = await response.json();

  const feature = data.features?.[0];
  if (!feature?.geometry?.coordinates) {
    throw new Error('No coordinates found for this place');
  }

  const coords = feature.geometry.coordinates as [number, number];
  const props = feature.properties || {};

  return {
    id: mapboxId,
    name: props.name || props.full_address || mapboxId,
    address: props.place_formatted || props.full_address || '',
    coordinates: coords,
  };
}
