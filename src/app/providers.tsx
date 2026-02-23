import { type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from '@/app/store';
import '@/styles/globals.css';

interface AppProvidersProps {
  children: ReactNode;
}

export const AppProviders = ({ children }: AppProvidersProps) => (
  <Provider store={store}>
    <BrowserRouter>{children}</BrowserRouter>
    <Toaster position="bottom-right" richColors />
  </Provider>
);
