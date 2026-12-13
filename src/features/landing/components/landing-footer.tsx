import Link from "next/link";
import { getCurrentYear } from "@/lib/static-year";
import { FooterNewsletter } from "./footer-newsletter";
import { FooterWordmark } from "./footer-wordmark";
import { QuantixLogo } from "./quantix-logo";

const FOOTER_LINKS = [
  { href: "#loop", label: "Loop" },
  { href: "#capabilities", label: "Capabilities" },
  { href: "#pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy & Security" },
  { href: "/terms", label: "Terms" },
];

/** Band 5: Architectural footer with cached year, legal routes, and oversized wordmark. */
export async function LandingFooter() {
  const year = await getCurrentYear();

  return (
    <footer className="bg-background">
      <div className="grid w-full gap-10 px-5 py-16 sm:px-10 lg:grid-cols-12 lg:items-end lg:px-14">
        <div className="space-y-4 lg:col-span-4">
          <QuantixLogo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Sales in. Statements out. Double-entry accounting built for small
            businesses.
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            &copy; {year} Quantix CD
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground lg:col-span-4"
        >
          {FOOTER_LINKS.map((item) =>
            item.href.startsWith("/") ? (
              <Link
                key={item.label}
                href={item.href}
                className="transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            ),
          )}
        </nav>

        <div id="contact" className="scroll-mt-24 space-y-2 lg:col-span-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Stay updated
          </span>
          <FooterNewsletter />
        </div>
      </div>

      <FooterWordmark />
    </footer>
  );
}
