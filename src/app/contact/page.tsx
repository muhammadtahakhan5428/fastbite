import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the FastBite team.",
};

export default function ContactPage() {
  return (
    <section className="mx-auto w-full max-w-content px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Contact
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-text sm:text-4xl">
          Questions or feedback?
        </h1>
        <p className="mt-3 text-sm text-muted sm:text-base">
          Send us a message and the FastBite team will get back to you as soon
          as possible.
        </p>
      </div>
      <ContactForm />
    </section>
  );
}
