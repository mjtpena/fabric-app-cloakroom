import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { CounterPage } from './pages/CounterPage';
import { HomePage } from './pages/HomePage';
import { LostPropertyPage } from './pages/LostPropertyPage';
import { RailWalkPage } from './pages/RailWalkPage';
import { StaffingPage } from './pages/StaffingPage';
import { TicketStubPage } from './pages/TicketStubPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/ticket-stub" element={<AppShell><TicketStubPage /></AppShell>} />
      <Route path="/counter" element={<AppShell><CounterPage /></AppShell>} />
      <Route path="/rail-walk" element={<AppShell><RailWalkPage /></AppShell>} />
      <Route path="/staffing" element={<AppShell><StaffingPage /></AppShell>} />
      <Route path="/lost-property" element={<AppShell><LostPropertyPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
