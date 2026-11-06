import { ArrowRight } from "lucide-react";

export default function WelcomePage() {
  return (
    <main>
      <button type="button">
        Continue <ArrowRight className="size-4" />
      </button>
      <svg className="size-2" viewBox="0 0 8 8" aria-hidden>
        <circle cx="4" cy="4" r="4" className="fill-primary" />
      </svg>
    </main>
  );
}
