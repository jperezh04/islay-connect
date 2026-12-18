import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { LandingPage } from "@/pages/LandingPage";
import { AuthPage } from "@/pages/AuthPage";
import { SupplierDashboardPage } from "@/pages/SupplierDashboardPage";
import { CompanyDashboardPage } from "@/pages/CompanyDashboardPage";
import { DemandMatchingPage } from "@/pages/DemandMatchingPage";
import { GapDiagnosisPage } from "@/pages/GapDiagnosisPage";
import { ObservatoryPage } from "@/pages/ObservatoryPage";
import { ContactsPage } from "@/pages/ContactsPage";
import { SuppliersDirectoryPage } from "@/pages/SuppliersDirectoryPage";

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/supplier" element={<SupplierDashboardPage />} />
          <Route path="/company" element={<CompanyDashboardPage />} />
          <Route path="/demands/:id/matching" element={<DemandMatchingPage />} />
          <Route path="/gaps" element={<GapDiagnosisPage />} />
          <Route path="/observatory" element={<ObservatoryPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/suppliers-directory" element={<SuppliersDirectoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
