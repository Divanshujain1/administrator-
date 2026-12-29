import { existsSync, readFileSync } from "node:fs";

// The frontend is a separate repository in CI. Verify cross-repo contracts
// when it is present in the local workspace; keep backend checks runnable alone.
export const readFrontendSource = (path) => {
  const roots = [
    "../../../PACEE-FRONTEND/PACEE-FRONTEND/pacee-next/",
    "../../../PACEE-frontend/pacee-next/",
  ];
  for (const root of roots) {
    const url = new URL(root + path, import.meta.url);
    if (existsSync(url)) return readFileSync(url, "utf8");
  }
  return null;
};
