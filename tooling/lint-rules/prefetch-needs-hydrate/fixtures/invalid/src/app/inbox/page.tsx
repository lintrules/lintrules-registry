import { Suspense } from "react";

import { prefetchInfinite, trpc } from "~/trpc/server";

import { ThreadList } from "./_components/thread-list";
import { ThreadListSkeleton } from "./_components/thread-list.skeleton";

export default function InboxPage() {
  prefetchInfinite(trpc.inbox.threads.infiniteQueryOptions({ limit: 30 })); // expect
  return (
    <Suspense fallback={<ThreadListSkeleton />}>
      <ThreadList />
    </Suspense>
  );
}
