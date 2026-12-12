import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { loadListings } from "./listings.server";

export const fetchListings = createServerFn({ method: "GET" }).handler(async () => loadListings());

export const fetchListing = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const [listing] = await loadListings(data.id);
    if (!listing) throw notFound();
    return listing;
  });
