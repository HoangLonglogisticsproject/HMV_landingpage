'use client';
import { QueryClient, QueryClientProvider, notifyManager } from '@tanstack/react-query';

// TanStack Query, for what a visitor sends (features/inquiries/useInquiryMutation.js). Nothing is read with it: the pages'
// content is rendered on the server. Each form brings this provider, so a page without a form does not load the library.

// The state of a send and what the form does with its answer land in one render, not a timer apart (the default).
notifyManager.setScheduler(queueMicrotask);

const OPTIONS = {
  defaultOptions: {
    mutations: {
      // Never repeated by the library: trying again is the buyer's choice, with the same idempotency key.
      retry: false,
      // Offline, a send fails at once and says so; the default would hold it unseen and send it later.
      networkMode: 'always',
      // The contact details of a send leave memory a second after its form.
      gcTime: 1_000,
    },
  },
};

let browserClient;

/** One client for the tab, shared by every form; on the server a new one per render, so no visitor meets another's. */
function queryClient() {
  if (typeof window === 'undefined') return new QueryClient(OPTIONS);
  browserClient ??= new QueryClient(OPTIONS);
  return browserClient;
}

export function QueryProvider({ children }) {
  return <QueryClientProvider client={queryClient()}>{children}</QueryClientProvider>;
}
