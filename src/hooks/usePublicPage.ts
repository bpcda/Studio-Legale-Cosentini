import { archivePath } from "@/lib/archive";
import { profile, professionalPaths } from "@/lib/pages";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { client, COLLECTIONS, DB_ID, isConfigured } from "@/lib/appwrite";

const channelName = "studio-publications";

export function notifyPublication(collection: string) {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(channelName);
  channel.postMessage(collection);
  channel.close();
}

export function usePublicPage<T>() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "") || "/";
  const queries = useQueryClient();
  const collection = path === archivePath ? "archive" : path.startsWith("/sentenze-commentate") ? COLLECTIONS.commented_sentences
    : path === "/lo-studio" ? COLLECTIONS.team_members : COLLECTIONS.articles;

  useEffect(() => {
    // Events contain no trusted HTML. Always re-read the server's public view.
    const refresh = () => { void queries.invalidateQueries({ queryKey: ["page", path] }); };
    const sources = path === profile ? [collection, COLLECTIONS.team_members, "archive"]
      : professionalPaths.includes(path) ? [collection, "archive"] : [collection];
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(channelName) : null;
    if (channel) channel.onmessage = event => { if (sources.includes(event.data)) refresh(); };
    const unsubscribe = isConfigured
      ? client.subscribe(sources.map(id => `databases.${DB_ID}.collections.${id}.documents`), refresh)
      : undefined;
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("pageshow", restore);
    return () => {
      // Discard the previous route on exit so returning always reads current publications.
      queries.removeQueries({ queryKey: ["page", path], exact: true });
      channel?.close();
      unsubscribe?.();
      window.removeEventListener("pageshow", restore);
    };
  }, [collection, path, queries]);

  return useQuery<T>({
    queryKey: ["page", path],
    refetchOnMount: false,
    refetchInterval: 60_000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await fetch("/data" + (path === "/" ? "/home" : path) + ".json", { signal, cache: "no-store" });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Page unavailable");
      return response.json();
    },
  });
}
