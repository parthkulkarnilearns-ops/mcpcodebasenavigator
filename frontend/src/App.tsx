import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RepositoryProvider } from "@/context/RepositoryContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { LandingPage } from "@/pages/LandingPage";
import { ConnectPage } from "@/pages/ConnectPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ExplorerPage } from "@/pages/ExplorerPage";
import { ArchitecturePage } from "@/pages/ArchitecturePage";
import { BugHunterPage } from "@/pages/BugHunterPage";
import { SecurityPage } from "@/pages/SecurityPage";
import { DocumentationPage } from "@/pages/DocumentationPage";
import { ChatPage } from "@/pages/ChatPage";
import { ImpactPage } from "@/pages/ImpactPage";
import { SettingsPage } from "@/pages/SettingsPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<DashboardLayout />}>
        <Route path="/connect" element={<ConnectPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/explorer" element={<ExplorerPage />} />
        <Route path="/architecture" element={<ArchitecturePage />} />
        <Route path="/bug-hunter" element={<BugHunterPage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/docs" element={<DocumentationPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/impact" element={<ImpactPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <RepositoryProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </RepositoryProvider>
  );
}
