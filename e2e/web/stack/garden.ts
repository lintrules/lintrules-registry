// The garden the pages render, planted the way users plant: commits on the git fixture server,
// indexed through indexRule, installs counted by resolveRule plants, and Rule.installs synced by the
// install-sync cron. lintrules is verified by the 0004 migration; weedy is not.
export const GARDEN = {
  verified: { owner: "lintrules", repo: "lintrules", rules: ["no-em-dash", "prefer-stub-env"] },
  unverified: { owner: "weedy", repo: "garden", rules: ["no-em-dash"] },
  // Projects that plant each rule today.
  plants: { "lintrules/lintrules/no-em-dash": 3, "lintrules/lintrules/prefer-stub-env": 1, "weedy/garden/no-em-dash": 1 },
} as const;
