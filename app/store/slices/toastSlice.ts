import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";

export type ToastKind = "success" | "error" | "info";
export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
}

const slice = createSlice({
  name: "toasts",
  initialState: [] as Toast[],
  reducers: {
    pushToast: {
      reducer: (state, action: PayloadAction<Toast>) => {
        state.push(action.payload);
        if (state.length > 4) state.shift();
      },
      prepare: (kind: ToastKind, message: string) => ({ payload: { id: nanoid(), kind, message } }),
    },
    dismissToast: (state, action: PayloadAction<string>) => state.filter((t) => t.id !== action.payload),
  },
});

export const { pushToast, dismissToast } = slice.actions;
export default slice.reducer;
