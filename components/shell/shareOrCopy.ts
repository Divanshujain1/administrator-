export async function shareOrCopy(
  title: string,
  text: string,
): Promise<"shared" | "copied"> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw err;
      }
    }
  }
  await navigator.clipboard.writeText(text);
  return "copied";
}
