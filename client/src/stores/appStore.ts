import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface Workspace {
  id: string;
  name: string;
  description: string;
  ownerId: string;
}

interface Connection {
  id: string;
  name: string;
  type: 'postgresql' | 'mysql';
}

interface AppState {
  user: User | null;
  token: string | null;
  currentWorkspace: Workspace | null;
  currentConnection: Connection | null;
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  chatPanelOpen: boolean;
  schemaPanelOpen: boolean;
  
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  setCurrentConnection: (connection: Connection | null) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleSidebar: () => void;
  toggleChatPanel: () => void;
  toggleSchemaPanel: () => void;
  logout: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      currentWorkspace: null,
      currentConnection: null,
      theme: 'light',
      sidebarCollapsed: false,
      chatPanelOpen: true,
      schemaPanelOpen: true,
      
      setUser: (user) => set({ user }),
      setToken: (token) => {
        if (token) {
          localStorage.setItem('token', token);
        } else {
          localStorage.removeItem('token');
        }
        set({ token });
      },
      setCurrentWorkspace: (workspace) => set({ currentWorkspace: workspace }),
      setCurrentConnection: (connection) => set({ currentConnection: connection }),
      setTheme: (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        set({ theme });
      },
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      toggleChatPanel: () => set((state) => ({ chatPanelOpen: !state.chatPanelOpen })),
      toggleSchemaPanel: () => set((state) => ({ schemaPanelOpen: !state.schemaPanelOpen })),
      logout: () => {
        localStorage.removeItem('token');
        set({
          user: null,
          token: null,
          currentWorkspace: null,
          currentConnection: null,
        });
      },
    }),
    {
      name: 'queryhive-storage',
      partialize: (state) => ({
        token: state.token,
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        chatPanelOpen: state.chatPanelOpen,
        schemaPanelOpen: state.schemaPanelOpen,
      }),
    }
  )
);
