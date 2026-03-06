export interface SelectedPlace {
  id: string;
  name: string;
  coordinates: [number, number]; // [lng, lat]
  address: string;
}
