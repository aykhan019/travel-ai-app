/**
 * Place search service — Mapbox Search Box API.
 * Provides suggest + retrieve, same as Google Maps autocomplete UX.
 */
import {MAPBOX_TOKEN, SEARCH_RESULT_LIMIT} from '../config/constants';
import type {SearchSuggestion, Place, LngLat} from '../models/Location';

const SESSION = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export async function suggestPlaces(
  query: string,
  proximity?: LngLat,
): Promise<SearchSuggestion[]> {
  if (!query.trim() || MAPBOX_TOKEN === 'pk.your_token_here') return [];

  const encoded = encodeURIComponent(query.trim());
  let url =
    `https://api.mapbox.com/search/searchbox/v1/suggest` +
    `?q=${encoded}` +
    `&access_token=${MAPBOX_TOKEN}` +
    `&session_token=${SESSION}` +
    `&limit=${SEARCH_RESULT_LIMIT}` +
    `&language=en` +
    `&types=poi,address`;

  if (proximity) {
    url += `&proximity=${proximity[0]},${proximity[1]}`;
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Search suggest failed: ${res.status}`);

  const data: any = await res.json();
  return (data.suggestions || []).map((s: any) => ({
    mapboxId: s.mapbox_id,
    name: s.name || s.full_address || '',
    address: s.place_formatted || s.full_address || '',
  }));
}

export async function retrievePlace(mapboxId: string): Promise<Place> {
  if (MAPBOX_TOKEN === 'pk.your_token_here') {
    throw new Error('Missing Mapbox token');
  }

  const url =
    `https://api.mapbox.com/search/searchbox/v1/retrieve/${mapboxId}` +
    `?access_token=${MAPBOX_TOKEN}` +
    `&session_token=${SESSION}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Search retrieve failed: ${res.status}`);

  const data: any = await res.json();
  const feature = data.features?.[0];
  if (!feature?.geometry?.coordinates) {
    throw new Error('No coordinates found for this place');
  }

  const raw = feature.geometry.coordinates as [number, number];
  const coords: LngLat = [Number(raw[0]), Number(raw[1])];
  if (!Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) {
    throw new Error('Invalid coordinates');
  }

  const props = feature.properties || {};
  return {
    id: mapboxId,
    name: props.name || props.full_address || mapboxId,
    address: props.place_formatted || props.full_address || '',
    coordinates: coords,
  };
}
