import { api } from "@/lib/api";

export type PublicPlace = {
  slug: string;
  name: string;
  city: string;
  address: string;
  sports: string[];
  sourceUrl: string;
  verifiedOn: string;
};

export async function fetchPublicVenueDirectory(city: string): Promise<PublicPlace[]> {
  const params = new URLSearchParams();
  if (city.trim()) params.set("city", city.trim());
  const query = params.size ? `?${params.toString()}` : "";
  const data = await api<{ places?: PublicPlace[] }>(`/api/v1/venues/public-directory${query}`);
  if (!Array.isArray(data.places)) throw new Error("Place directory returned an unexpected response.");
  return data.places.filter((place) =>
    typeof place.slug === "string" &&
    typeof place.name === "string" &&
    typeof place.address === "string" &&
    Array.isArray(place.sports) &&
    typeof place.sourceUrl === "string" &&
    place.sourceUrl.startsWith("https://"),
  );
}
