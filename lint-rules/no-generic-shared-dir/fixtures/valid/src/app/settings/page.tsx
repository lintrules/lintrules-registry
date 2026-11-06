import { slugify } from "./_utils/slugify";

export default function SettingsPage() {
  return <h1>{slugify("Account Settings")}</h1>;
}
