import { QueryClient } from "@tanstack/react-query";

// Data the server rendered stays fresh for a minute, so the browser does not ask for it again on load.
export const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
