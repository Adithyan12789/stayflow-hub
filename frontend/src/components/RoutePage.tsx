"use client";

import dynamic from "next/dynamic";

const pages = {
  home: dynamic(() => import("@/screens/Home"), { ssr: false }),
  stay: dynamic(() => import("@/screens/GuestStayPage"), { ssr: false }),
  profile: dynamic(() => import("@/screens/GuestProfilePage"), { ssr: false }),
  checkout: dynamic(() => import("@/screens/GuestCheckoutPage"), { ssr: false }),
  confirmation: dynamic(() => import("@/screens/BookingConfirmationPage"), { ssr: false }),
  dashboard: dynamic(() => import("@/screens/HostDashboard"), { ssr: false }),
  hostOnboarding: dynamic(() => import("@/screens/HostOnboardingPage"), { ssr: false }),
  login: dynamic(() => import("@/screens/WorkspacePages").then((module) => module.LoginPage), { ssr: false }),
  signup: dynamic(() => import("@/screens/WorkspacePages").then((module) => module.SignupPage), { ssr: false }),
  stays: dynamic(() => import("@/screens/ConnectedWorkspacePages").then((module) => module.ConnectedStaysPage), { ssr: false }),
  rooms: dynamic(() => import("@/screens/ConnectedWorkspacePages").then((module) => module.ConnectedRoomsPage), { ssr: false }),
  bookings: dynamic(() => import("@/screens/ConnectedWorkspacePages").then((module) => module.ConnectedBookingsPage), { ssr: false }),
  notFound: dynamic(() => import("@/screens/NotFound"), { ssr: false }),
};

export type ClientPageKey = keyof typeof pages;

export default function RoutePage({ page }: { page: ClientPageKey }) {
  const Page = pages[page];
  return <Page />;
}
