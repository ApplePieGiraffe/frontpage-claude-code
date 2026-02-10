import Link from "next/link";
import {
  Rss,
  Search,
  Bookmark,
  LayoutGrid,
  Sparkles,
  BarChart3,
  ArrowRight,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <header className="border-b border-border-default">
        <div className="mx-auto flex max-w-page items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <Rss className="h-6 w-6 text-accent" />
            <span className="text-lg font-bold text-text-primary">
              Frontpage
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-secondary"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="px-6 py-20 md:py-32">
        <div className="mx-auto max-w-page text-center">
          <h1 className="mx-auto max-w-3xl text-3xl font-bold leading-tight text-text-primary md:text-3xl">
            Your personalized front page for tech content
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-text-secondary">
            Aggregate RSS and Atom feeds into a single, beautifully organized
            dashboard. Track what you&apos;ve read, bookmark what matters, and
            discover new sources.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-base font-medium text-white hover:bg-accent-hover"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <form action="/api/guest/init" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg border border-border-default px-6 py-3 text-base font-medium text-text-primary hover:bg-bg-secondary"
              >
                Try as Guest
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="border-t border-border-default bg-bg-secondary px-6 py-20">
        <div className="mx-auto max-w-page">
          <h2 className="mb-12 text-center text-xl font-semibold text-text-primary">
            Everything you need for your daily reading
          </h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Rss className="h-6 w-6" />}
              title="Smart Feed Management"
              description="Add any RSS or Atom feed. Organize by category, track health status, and import/export via OPML."
            />
            <FeatureCard
              icon={<Search className="h-6 w-6" />}
              title="Instant Search"
              description="Find any article across all your feeds in milliseconds. Filter by category, date, or source."
            />
            <FeatureCard
              icon={<Sparkles className="h-6 w-6" />}
              title="AI Summaries"
              description="Get two-sentence summaries and topic tags for any article, powered by Claude AI."
            />
            <FeatureCard
              icon={<BarChart3 className="h-6 w-6" />}
              title="Reading Analytics"
              description="Track your reading streak, see category breakdowns, and visualize your reading habits."
            />
          </div>
        </div>
      </section>

      {/* Layout Preview */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-page text-center">
          <h2 className="mb-4 text-xl font-semibold text-text-primary">
            Read your way
          </h2>
          <p className="mx-auto mb-8 max-w-lg text-text-secondary">
            Switch between List, Compact, Cards, and Magazine layouts. Customize
            your reading experience across all devices.
          </p>
          <div className="grid gap-4 md:grid-cols-4">
            <LayoutPreview
              icon={<LayoutGrid className="h-5 w-5" />}
              title="List"
              description="Clean and scannable"
            />
            <LayoutPreview
              icon={<LayoutGrid className="h-5 w-5" />}
              title="Compact"
              description="Dense, no images"
            />
            <LayoutPreview
              icon={<LayoutGrid className="h-5 w-5" />}
              title="Cards"
              description="Visual grid layout"
            />
            <LayoutPreview
              icon={<Bookmark className="h-5 w-5" />}
              title="Magazine"
              description="Editorial feel"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border-default bg-bg-secondary px-6 py-16">
        <div className="mx-auto max-w-page text-center">
          <h2 className="mb-4 text-xl font-semibold text-text-primary">
            Start reading smarter today
          </h2>
          <p className="mx-auto mb-6 max-w-md text-text-secondary">
            No credit card required. Try the full experience as a guest, or sign
            up to save your progress.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-base font-medium text-white hover:bg-accent-hover"
            >
              Create Account
            </Link>
            <form action="/api/guest/init" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg border border-border-default px-6 py-3 text-base font-medium text-text-primary hover:bg-bg-primary"
              >
                Try as Guest
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-default px-6 py-8">
        <div className="mx-auto flex max-w-page items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-text-tertiary">
            <Rss className="h-4 w-4" />
            <span>Frontpage</span>
          </div>
          <p className="text-xs text-text-tertiary">
            Built with Next.js, Supabase, and Claude AI
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border-default bg-surface p-6">
      <div className="mb-3 inline-flex rounded-lg bg-accent-subtle p-2.5 text-accent">
        {icon}
      </div>
      <h3 className="mb-2 font-semibold text-text-primary">{title}</h3>
      <p className="text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
    </div>
  );
}

function LayoutPreview({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border-default bg-surface p-5 text-center">
      <div className="mx-auto mb-2 inline-flex text-text-tertiary">{icon}</div>
      <p className="text-sm font-medium text-text-primary">{title}</p>
      <p className="text-xs text-text-tertiary">{description}</p>
    </div>
  );
}
