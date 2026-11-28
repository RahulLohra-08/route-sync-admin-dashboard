import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ThemeMode = "light" | "dark";

interface UiState {
  theme: ThemeMode;
  sidebarOpen: boolean;
}

const slice = createSlice({
  name: "ui",
  initialState: { theme: "light", sidebarOpen: false } as UiState,
  reducers: {
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
  },
});

export const { setTheme, setSidebarOpen } = slice.actions;
export default slice.reducer;
