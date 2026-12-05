/**
 * App shell — router + auth gate. Route guards live here: signed-out users
 * see the Login screen (with any deep-link destination preserved); signed-in
 * users get the app with the left-nav project layout. Session restoration is
 * awaited before rendering anything so a refresh never flashes the login.
 */

import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./lib/auth";
import LoginRoute from "./components/LoginRoute";
import ProjectListPage from "./pages/ProjectListPage";
import CreateProjectPage from "./pages/CreateProjectPage";
import JoinPage from "./pages/JoinPage";
import ProjectLayout from "./pages/ProjectLayout";
import { lazy, Suspense, type ReactNode } from "react";

// Project pages are code-split: the first paint (login / project list) no longer
// downloads every project screen. Each page is a default export, so lazy() works as-is.
const OverviewPage = lazy(() => import("./pages/OverviewPage"));
const TasksPage = lazy(() => import("./pages/TasksPage"));
const TeamPage = lazy(() => import("./pages/TeamPage"));
const EnvironmentPage = lazy(() => import("./pages/EnvironmentPage"));
const DecisionsPage = lazy(() => import("./pages/DecisionsPage"));
const ContractsPage = lazy(() => import("./pages/ContractsPage"));
const ActivityPage = lazy(() => import("./pages/ActivityPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

function Page({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="app-center" role="status">
          Loading…
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

/** Signed-in-only gate. Remembers where the user was heading. */
function RequireAuth() {
  const { session } = useAuth();
  const location = useLocation();
  if (session === undefined) {
    return (
      <div className="app-center" role="status">
        Loading…
      </div>
    );
  }
  if (session === null) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

/** Signed-in users never see /login — bounced by the /login route itself. */

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<RequireAuth />}>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<ProjectListPage />} />
        <Route path="/projects/new" element={<CreateProjectPage />} />
        <Route path="/join/:code" element={<JoinPage />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/projects/:projectId" element={<ProjectLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Page><OverviewPage /></Page>} />
          <Route path="tasks" element={<Page><TasksPage /></Page>} />
          <Route path="team" element={<Page><TeamPage /></Page>} />
          <Route path="environment" element={<Page><EnvironmentPage /></Page>} />
          <Route path="decisions" element={<Page><DecisionsPage /></Page>} />
          <Route path="contracts" element={<Page><ContractsPage /></Page>} />
          <Route path="activity" element={<Page><ActivityPage /></Page>} />
          <Route path="settings" element={<Page><SettingsPage /></Page>} />
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <div className="app-center">
            <h1>Page not found</h1>
            <a href="/projects">Go to your projects</a>
          </div>
        }
      />
    </Routes>
  );
}
