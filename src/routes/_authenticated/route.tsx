import { createFileRoute, redirect, Outlet } from '@tanstack/react-router';
import { libraryClient } from '@/lib/library-client';
import { LoadingState, DataError } from '@/components/library/common';
export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data: { user } } = await libraryClient.auth.getUser();
    if (!user) throw redirect({ to: '/prijava', search: { redirect: location.href } });
    return { user };
  },
  component: Outlet,
  pendingComponent: LoadingState,
  errorComponent: DataError,
});
