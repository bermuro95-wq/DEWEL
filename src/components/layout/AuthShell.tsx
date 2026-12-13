"use client";

import Link from "next/link";
import Image from "next/image";
import { FadeIn } from "@/components/motion/FadeIn";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-dewel-neutral-50 lg:grid lg:grid-cols-2">
      {/* Visual panel */}
      <div className="relative hidden overflow-hidden bg-dewel-navy lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-20 h-64 w-64 rounded-full bg-dewel-teal/25 blur-3xl" />
          <div className="absolute bottom-10 right-0 h-80 w-80 rounded-full bg-dewel-teal/15 blur-3xl" />
        </div>
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <Image
            src="/branding/dewel-logo-official.gif"
            unoptimized
            alt="DEWEL"
            width={48}
            height={48}
            className="h-12 w-12 object-contain"
          />
          <span className="text-lg font-bold text-white">DEWEL</span>
        </Link>
        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-bold leading-tight text-white">
            Secure digital health management
          </h2>
          <p className="mt-4 text-base leading-relaxed text-dewel-navy-200">
            Access your participant portal or staff workspace with role-based
            permissions designed for clinical and programme operations.
          </p>
        </div>
        <p className="relative z-10 text-xs text-dewel-navy-300">
          © {new Date().getFullYear()} DEWEL · Associated with EMBARK Consulting PLC
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/branding/dewel-logo-official.gif"
                unoptimized
                alt="DEWEL"
                width={40}
                height={40}
                className="h-10 w-10 object-contain"
              />
              <span className="font-bold text-dewel-navy">DEWEL</span>
            </Link>
          </div>
          <FadeIn>
            <h1 className="text-2xl font-bold tracking-tight text-dewel-navy">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-sm text-dewel-neutral-500">{subtitle}</p>
            ) : null}
            <div className="mt-8">{children}</div>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}
