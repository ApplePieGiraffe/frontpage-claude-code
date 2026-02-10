"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { UserPlus, Mail, Lock, User, Loader2, CheckCircle } from "lucide-react";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: displayName,
          },
        },
      });

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-lg border border-border-default bg-surface shadow-md">
        <div className="px-6 py-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
            <CheckCircle className="h-6 w-6 text-success" />
          </div>
          <h1 className="text-xl font-semibold text-text-primary">
            Check your email
          </h1>
          <p className="mt-2 text-sm text-text-secondary max-w-xs mx-auto">
            We&apos;ve sent a confirmation link to{" "}
            <span className="font-medium text-text-primary">{email}</span>.
            Click the link to activate your account.
          </p>
          <Link
            href="/login"
            className={cn(
              "mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white",
              "transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent/20 focus:ring-offset-2"
            )}
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border-default bg-surface shadow-md">
      <div className="px-6 pt-8 pb-2 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent-subtle">
          <UserPlus className="h-6 w-6 text-accent" />
        </div>
        <h1 className="text-xl font-semibold text-text-primary">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Get started with Frontpage
        </p>
      </div>

      <form onSubmit={handleSubmit} className="px-6 py-6 space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-error/20 bg-error/5 px-4 py-3 text-sm text-error"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="display-name"
            className="block text-sm font-medium text-text-primary"
          >
            Display name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
            <input
              id="display-name"
              name="display_name"
              type="text"
              autoComplete="name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className={cn(
                "block w-full rounded-md border border-border-default bg-bg-primary py-2.5 pl-10 pr-3 text-sm text-text-primary placeholder:text-text-tertiary",
                "transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              )}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-sm font-medium text-text-primary"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={cn(
                "block w-full rounded-md border border-border-default bg-bg-primary py-2.5 pl-10 pr-3 text-sm text-text-primary placeholder:text-text-tertiary",
                "transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              )}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="password"
            className="block text-sm font-medium text-text-primary"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              aria-describedby="password-hint"
              className={cn(
                "block w-full rounded-md border border-border-default bg-bg-primary py-2.5 pl-10 pr-3 text-sm text-text-primary placeholder:text-text-tertiary",
                "transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              )}
            />
          </div>
          <p id="password-hint" className="text-xs text-text-tertiary">
            Must be at least 6 characters long.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white",
            "transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent/20 focus:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <div className="border-t border-border-subtle px-6 py-4">
        <p className="text-center text-sm text-text-secondary">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-accent hover:text-accent-hover transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
