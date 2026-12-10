"use client";

import dynamic from "next/dynamic";

const App = dynamic(
  () => import("@/components/App").then((module) => module.App),
  {
    ssr: false,
    loading: () => (
      <main className="flex h-screen items-center justify-center bg-void">
        <span className="h-2 w-2 animate-pulse rounded-full bg-cream/60" />
      </main>
    ),
  },
);

export default function Page() {
  return <App />;
}
