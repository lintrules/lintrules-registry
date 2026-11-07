import { createWebRouter } from "../../trpc";
import { leaderboard } from "./leaderboard";
import { owner } from "./owner";
import { rule } from "./rule";
import { ruleActivity } from "./rule-activity";
import { totals } from "./totals";

// What the site's pages read. The CLI's router is separate, so its generated contract never changes here.
export const webRouter = createWebRouter({ leaderboard, totals, rule, ruleActivity, owner });
