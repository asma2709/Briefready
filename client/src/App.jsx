import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ToastProvider from "./components/ToastProvider";
import WorkspaceLayout from "./components/WorkspaceLayout";
import LandingPage from "./pages/LandingPage";
import DashboardPage from "./pages/DashboardPage";
import ProjectsPage from "./pages/ProjectsPage";
import NewAnalysisPage from "./pages/NewAnalysisPage";
import WorkspacePage from "./pages/WorkspacePage";
import AssistantPage from "./pages/AssistantPage";
import ReadinessPage from "./pages/ReadinessPage";
import SettingsPage from "./pages/SettingsPage";
import { useTheme } from "./hooks/useTheme";
import {
  KEYS,
  deleteFromHistory,
  isValidSession,
  load,
  loadHistory,
  remove,
  save,
  upsertHistory,
} from "./lib/storage";
import "./App.css";

function createSession(requestText, { analysis, meta }, customTitle = "") {
  const now = Date.now();
  return {
    id: globalThis.crypto?.randomUUID?.() ?? String(now),
    title: customTitle || undefined,
    createdAt: now,
    updatedAt: now,
    requestText,
    analysis,
    meta,
    brief: analysis.project_brief,
    checklist: analysis.checklist.map((text, i) => ({ id: `k${i}`, text, done: false })),
    answeredQuestions: [],
  };
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [projects, setProjects] = useState(() => {
    const hist = loadHistory();
    const current = load(KEYS.current, null);
    if (isValidSession(current) && !hist.some((h) => h.id === current.id)) {
      return [current, ...hist];
    }
    return hist;
  });
  const [activeSession, setActiveSession] = useState(() => {
    const saved = load(KEYS.current, null);
    if (isValidSession(saved)) return saved;
    const hist = loadHistory();
    return hist[0] || null;
  });
  const [profile, setProfile] = useState(() =>
    load(KEYS.profile, { name: "", role: "Freelance Developer", email: "" })
  );

  // Persist active session and project history safely
  useEffect(() => {
    if (!activeSession) return;
    const timer = setTimeout(() => {
      save(KEYS.current, activeSession);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeSession]);

  const handleCreated = useCallback((requestText, data, customTitle) => {
    const created = createSession(requestText, data, customTitle);
    setActiveSession(created);
    setProjects(upsertHistory(created));
    save(KEYS.current, created);
    return created;
  }, []);

  const handleSelectProject = useCallback((project) => {
    setActiveSession(project);
    save(KEYS.current, project);
  }, []);

  const handleUpdateProject = useCallback((id, patch) => {
    const now = Date.now();
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p));
      const updated = next.find((p) => p.id === id);
      if (updated) upsertHistory(updated);
      return next;
    });
    setActiveSession((prev) => (prev && prev.id === id ? { ...prev, ...patch, updatedAt: now } : prev));
  }, []);

  const handleRenameProject = useCallback(
    (id, newTitle) => {
      handleUpdateProject(id, { title: newTitle });
    },
    [handleUpdateProject]
  );

  const handleDeleteProject = useCallback((id) => {
    const remaining = deleteFromHistory(id);
    setProjects(remaining);
    setActiveSession((prev) => {
      if (!prev || prev.id !== id) return prev;
      const fallback = remaining[0] || null;
      if (fallback) save(KEYS.current, fallback);
      else remove(KEYS.current);
      return fallback;
    });
  }, []);

  const handleClearAllProjects = useCallback(() => {
    remove(KEYS.current);
    remove(KEYS.history);
    setProjects([]);
    setActiveSession(null);
  }, []);

  const handleUpdateProfile = useCallback((nextProfile) => {
    setProfile(nextProfile);
    save(KEYS.profile, nextProfile);
  }, []);

  const withShell = (node) => (
    <WorkspaceLayout theme={theme} onToggleTheme={toggleTheme} activeSession={activeSession}>
      {node}
    </WorkspaceLayout>
  );

  return (
    <ToastProvider>
      <Routes>
        <Route
          path="/"
          element={<LandingPage theme={theme} onToggleTheme={toggleTheme} projectCount={projects.length} />}
        />
        <Route
          path="/dashboard"
          element={withShell(
            <DashboardPage projects={projects} onOpenProject={handleSelectProject} profile={profile} />
          )}
        />
        <Route
          path="/projects"
          element={withShell(
            <ProjectsPage
              projects={projects}
              onOpenProject={handleSelectProject}
              onRenameProject={handleRenameProject}
              onDeleteProject={handleDeleteProject}
            />
          )}
        />
        <Route
          path="/new"
          element={withShell(<NewAnalysisPage onCreated={handleCreated} />)}
        />
        <Route
          path="/workspace"
          element={withShell(
            <WorkspacePage
              projects={projects}
              activeSession={activeSession}
              onSelectProject={handleSelectProject}
              onUpdateProject={handleUpdateProject}
            />
          )}
        />
        <Route
          path="/workspace/:id"
          element={withShell(
            <WorkspacePage
              projects={projects}
              activeSession={activeSession}
              onSelectProject={handleSelectProject}
              onUpdateProject={handleUpdateProject}
            />
          )}
        />
        <Route
          path="/brief"
          element={withShell(
            <WorkspacePage
              projects={projects}
              activeSession={activeSession}
              onSelectProject={handleSelectProject}
              onUpdateProject={handleUpdateProject}
              forcedTab="brief"
            />
          )}
        />
        <Route
          path="/assistant"
          element={withShell(
            <AssistantPage
              projects={projects}
              activeSession={activeSession}
              onSelectProject={handleSelectProject}
            />
          )}
        />
        <Route
          path="/readiness"
          element={withShell(
            <ReadinessPage
              projects={projects}
              activeSession={activeSession}
              onSelectProject={handleSelectProject}
            />
          )}
        />
        <Route
          path="/settings"
          element={withShell(
            <SettingsPage
              theme={theme}
              onToggleTheme={toggleTheme}
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              projectCount={projects.length}
              onClearAllProjects={handleClearAllProjects}
            />
          )}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ToastProvider>
  );
}
