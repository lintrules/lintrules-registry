export type ProjectStatus = "active" | "archived";
export interface StatusBadge {
  label: string;
}

export function isArchived(status: ProjectStatus) {
  return status === "archived";
}
