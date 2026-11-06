import { AppShell } from "../_components/app-shell";
import { lodashLike } from "some-package/_internal";

export default function SettingsPage() {
  return <AppShell>{lodashLike()}</AppShell>;
}
