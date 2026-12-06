import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type SideNavState = {
  // Desktop మాత్రమే: true అయితే icons మాత్రమే కనిపించే సన్నని sidebar
  collapsed: boolean;
  toggleCollapsed: () => void;
};

// Refresh చేసినా user ఎంచుకున్నది గుర్తుండాలి. Mobile drawer open state ఇక్కడ ఉండదు: అది StudioLayout లో
export const useSideNavStore = create<SideNavState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
    }),
    {
      name: "weatblog-sidenav",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ collapsed: state.collapsed }),
    },
  ),
);
