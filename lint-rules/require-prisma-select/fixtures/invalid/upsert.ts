import { db } from "~/server/db";

export const setPlan = (orgId: string, plan: string) =>
  db.subscription.upsert({ // expect
    where: { orgId },
    create: { orgId, plan },
    update: { plan },
  });

export const archive = (id: string) => db.project.update({ where: { id }, data: { archived: true } }); // expect
