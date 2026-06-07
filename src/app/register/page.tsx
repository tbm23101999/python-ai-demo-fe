import { Suspense } from "react";

import RegisterForm from "./register-form";

function RegisterFallback() {
  return (
    <div className="flex h-full items-center justify-center bg-zinc-50 font-sans dark:bg-zinc-950">
      <div className="h-10 w-10 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <RegisterForm />
    </Suspense>
  );
}
