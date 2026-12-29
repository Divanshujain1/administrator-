// Read-only smoke check against a configured test database.
import "dotenv/config";
import app from "../src/app.js";

const server = app.listen(0, "127.0.0.1");
try {
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/venues/public-directory?city=Pune`);
  const body = await response.json();
  if (response.status !== 200 || !Array.isArray(body.places) || body.places.length < 3) {
    throw new Error(`Public directory smoke failed: HTTP ${response.status}`);
  }
  if (body.places.some((place) => !place.sourceUrl?.startsWith("https://"))) {
    throw new Error("Directory contains a place without an official source URL.");
  }
  console.log(`GET /api/v1/venues/public-directory: HTTP 200, ${body.places.length} sourced places`);

  for (const [path, key] of [
    ["/api/v1/venues?city=Pune", "venues"],
    ["/api/v1/events?city=Pune&sort=soonest", "events"],
  ]) {
    const listingResponse = await fetch(`http://127.0.0.1:${address.port}${path}`);
    const listing = await listingResponse.json();
    if (listingResponse.status !== 200 || !Array.isArray(listing[key])) {
      throw new Error(`${path} failed: HTTP ${listingResponse.status}`);
    }
    if (listing[key].some((item) => String(item.name ?? item.title).includes("Demo"))) {
      throw new Error(`${path} still exposes demo listings`);
    }
    console.log(`${path}: HTTP 200, ${listing[key].length} real listing(s)`);
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}
