"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { appendCallbackParam } from "@/features/auth/utils/safe-callback";

interface CallbackLinkProps {
  href: string;
  className?: string;
  children: React.ReactNode;
}

function CallbackLinkInner({ href, className, children }: CallbackLinkProps) {
  const searchParams = useSearchParams();
  const callback = searchParams.get("callback");
  return (
    <Link href={appendCallbackParam(href, callback)} className={className}>
      {children}
    </Link>
  );
}

export function CallbackLink({ href, className, children }: CallbackLinkProps) {
  return (
    <Suspense fallback={<Link href={href} className={className}>{children}</Link>}>
      <CallbackLinkInner href={href} className={className}>
        {children}
      </CallbackLinkInner>
    </Suspense>
  );
}
