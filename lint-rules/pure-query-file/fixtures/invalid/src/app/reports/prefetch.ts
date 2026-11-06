import { db } from "~/server/db"; // expect
import { prefetch, trpc } from "~/trpc/server";

console.log("prefetching reports"); // expect

export async function prefetchReports(orgId: string) {
  const org = await db.organization.findUnique({ where: { id: orgId } }); // expect
  if (org) prefetch(trpc.report.list.queryOptions({ orgId: org.id }));
}
