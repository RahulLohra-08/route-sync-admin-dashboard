import { combineReducers, configureStore, type UnknownAction } from "@reduxjs/toolkit";

import { setSessionExpiredHandler } from "~/services/api/client";
import authReducer, { loggedOut } from "./slices/authSlice";
import busReducer from "./slices/busSlice";
import driverReducer from "./slices/driverSlice";
import routeReducer from "./slices/routeSlice";
import toastReducer from "./slices/toastSlice";
import trackingReducer from "./slices/trackingSlice";
import tripReducer from "./slices/tripSlice";
import uiReducer from "./slices/uiSlice";
import userReducer from "./slices/userSlice";

const appReducer = combineReducers({
  auth: authReducer,
  buses: busReducer,
  drivers: driverReducer,
  users: userReducer,
  routes: routeReducer,
  trips: tripReducer,
  tracking: trackingReducer,
  toasts: toastReducer,
  ui: uiReducer,
});

/** Logout / session expiry wipes every cached entity (and keeps nothing sensitive). */
const rootReducer = (state: ReturnType<typeof appReducer> | undefined, action: UnknownAction) => {
  if (loggedOut.match(action)) {
    const ui = state?.ui;
    state = undefined;
    const next = appReducer(state, action);
    return ui ? { ...next, ui } : next;
  }
  return appReducer(state, action);
};

export const store = configureStore({ reducer: rootReducer });

setSessionExpiredHandler(() => store.dispatch(loggedOut("expired")));

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
