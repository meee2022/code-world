import { v } from "convex/values";
export const operations = v.optional(
  v.object({
    platforms: v.array(v.string()),
    fields: v.record(v.string(), v.string()),
    checked: v.array(v.string()),
    tasks: v.array(
      v.object({
        title: v.string(),
        owner: v.string(),
        due: v.string(),
        done: v.boolean(),
        kind: v.string(),
      }),
    ),
  }),
);
