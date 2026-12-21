import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-1 flex-col items-center justify-center gap-5 px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">
        Error 404
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
        Page not found
      </h1>
      <p className="max-w-md text-base text-muted">
        The page you are looking for does not exist or may have moved. Head back
        to the menu to keep browsing FastBite.
      </p>
      <Link
        href="/#menu"
        className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-strong"
      >
        Browse the menu
      </Link>
    </main>
  );
}
