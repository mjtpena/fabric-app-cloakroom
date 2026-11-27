import { Archive, BarChart3, Compass, Info, Shirt, Ticket, UserCheck } from 'lucide-react';
import type { ReactNode } from 'react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const navIcons: Record<string, ReactNode> = {
  '/': <Shirt />,
  '/ticket-stub': <Ticket />,
  '/counter': <UserCheck />,
  '/rail-walk': <Compass />,
  '/staffing': <BarChart3 />,
  '/lost-property': <Archive />,
  '/about': <Info />,
};

mountApp({ ...config, nav: config.nav.map((item) => ({ ...item, icon: navIcons[item.to] })) }, <App />);
