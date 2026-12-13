import { cacheLife } from "next/cache";

export async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("staticContent");
  return new Date().getFullYear();
}
