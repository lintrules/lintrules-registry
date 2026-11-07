// Midnight UTC of the day `at` falls on, moved by `days`. InstallDay rows are keyed by UTC day.
export const utcDay = (at: Date, days = 0) => new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() + days));
