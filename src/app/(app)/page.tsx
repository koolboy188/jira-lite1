import Link from "next/link";

export default function AppHomePage() {
  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">Welcome to Jira Lite AI</h2>
      <p className="mt-2 text-sm text-zinc-600">
        Start by creating a team to organize your projects and issues.
      </p>
      <Link
        href="/teams"
        className="mt-4 inline-flex rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
      >
        Go to Teams
      </Link>
    </div>
  );
}


