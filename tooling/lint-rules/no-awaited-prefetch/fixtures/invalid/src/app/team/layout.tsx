import { getQueryClient, trpc } from "~/trpc/server";

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(trpc.team.current.queryOptions()); // expect
  await queryClient.prefetchInfiniteQuery(trpc.team.activity.infiniteQueryOptions({ limit: 10 })); // expect
  return <section>{children}</section>;
}
