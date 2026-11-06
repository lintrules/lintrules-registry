export const PROJECT_STATUSES = ["active", "archived"] as const;

export function isArchived(status: string) { // expect
  return status === "archived";
}

export const statusLabel = (status: string) => status.toUpperCase(), // expect
  statusColor = (status: string) => (status === "active" ? "green" : "gray"); // expect
