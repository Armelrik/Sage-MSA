import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Meta } from "./types";

/** Référentiels (églises, catégories, livres…), gardés en cache 1 h. */
export const useMeta = () => useQuery({ queryKey: ["meta"], queryFn: () => api<Meta>("/meta"), staleTime: 3_600_000 });
