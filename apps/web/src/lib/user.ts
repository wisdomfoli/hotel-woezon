import { useQuery } from "@tanstack/react-query";
import { api } from "./api.ts";

export const useUser = () => useQuery({ queryKey: ["me"], queryFn: api.me, staleTime: 5 * 60_000 });
