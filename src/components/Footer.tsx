import { storeConfig } from "@/data";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-content flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-base font-extrabold tracking-tight text-text">
            FastBite
          </p>
          <p className="mt-1">{storeConfig.branch.name}</p>
          <p>{storeConfig.branch.address}</p>
        </div>
        <div className="sm:text-right">
          <p>{storeConfig.branch.hours}</p>
          <p className="mt-1">
            Call us:{" "}
            <a
              href={`tel:${storeConfig.branch.phone.replace(/\s+/g, "")}`}
              className="font-semibold text-accent hover:underline"
            >
              {storeConfig.branch.phone}
            </a>
          </p>
          <p className="mt-1">Cash on delivery or pickup.</p>
        </div>
      </div>
    </footer>
  );
}
