import { webProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { searchNamespace } from "../../../search/turbopuffer";
import { readLeaderboard } from "./_utils/read-leaderboard";
import { leaderboardSchema } from "./leaderboard.schema";

export const leaderboard = webProcedure
  .input(leaderboardSchema.input)
  .output(leaderboardSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await readLeaderboard(ctx.db, searchNamespace(), input)));
