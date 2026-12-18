import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";
const crons = cronJobs();
crons.interval("Check configured sites", { minutes: 10 }, internal.ops.scan);
crons.daily(
  "Operations digest",
  { hourUTC: 6, minuteUTC: 0 },
  internal.ops.daily,
);
export default crons;
