import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";

export function usePublicPage<T>() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "") || "/";
  return useQuery<T>({
    queryKey: ["page", path],
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const response = await fetch("/data" + (path === "/" ? "/home" : path) + ".json");
      if (!response.ok) throw new Error("Page unavailable");
      return response.json();
    },
  });
}
