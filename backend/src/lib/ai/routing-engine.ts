import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import type { SelectedPlace } from "@/types/api";

const LLMStopSchema = z.object({
  id: z.string().describe("The original place id passed in"),
  order: z.number().int().positive().describe("Position in the optimized route, starting at 1"),
  name: z.string().describe("Name of the place"),
  category: z.enum(["landmark", "food", "shopping", "culture", "nature"]),
  coordinates: z.tuple([z.number(), z.number()]).describe("[longitude, latitude]"),
  duration: z.number().int().positive().describe("Recommended minutes to spend here"),
  crowdLevel: z.enum(["low", "medium", "high"]),
  arrivalTime: z.string().describe("Estimated arrival time, e.g. '10:30 AM'"),
  notes: z.string().describe("Short insider tip for the visitor"),
});

const LLMRouteSchema = z.object({
  fromStopId: z.string(),
  toStopId: z.string(),
  mode: z.enum(["walk", "transit"]).describe("walk if <2km, transit otherwise"),
  durationMinutes: z.number().int().positive().describe("Estimated travel time in minutes"),
  distanceMeters: z.number().int().positive().describe("Approximate distance in meters"),
});

const ItineraryOutputSchema = z.object({
  stops: z.array(LLMStopSchema).describe("Ordered list of stops in the optimal geographic route"),
  routes: z.array(LLMRouteSchema).describe("Travel segments between each consecutive pair of stops"),
});

export type LLMItineraryOutput = z.infer<typeof ItineraryOutputSchema>;

export async function generateOptimalRoute(
  places: SelectedPlace[],
  startTime: string = "9:00 AM",
  city: string = "Paris"
): Promise<LLMItineraryOutput> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY environment variable");
  }

  const model = new ChatOpenAI({
    modelName: "gpt-5-nano",
    openAIApiKey: apiKey,
  });

  const structuredModel = model.withStructuredOutput(ItineraryOutputSchema, {
    name: "generate_itinerary",
  });

  const placesDescription = places
    .map(
      (p, i) =>
        `${i + 1}. "${p.name}" at coordinates [${p.coordinates[0]}, ${p.coordinates[1]}] (${p.address})`
    )
    .join("\n");

  const prompt = `You are an expert travel planner for ${city}. A visitor wants to see these places in a single day:

${placesDescription}

Your job:
1. Arrange these places into the most geographically efficient walking order, minimizing backtracking.
2. For each place, estimate a realistic visit duration, crowd level based on general knowledge, and provide a short insider tip.
3. Calculate arrival times starting from ${startTime}, accounting for travel time between stops.
4. For the route between each consecutive pair of stops, estimate the walking/transit time and distance. Use "walk" if the distance is under 2km, "transit" otherwise.
5. Each stop MUST use the exact id and coordinates from the input. Do not invent new coordinates.

Be practical and realistic with time estimates. Parisians walk at about 5 km/h on city streets.`;

  const result = await structuredModel.invoke(prompt);
  return result;
}
