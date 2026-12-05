import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, CustomerProfile } from '@avenzo/shared';

/**
 * The access token is kept in memory only (never localStorage), so injected
 * scripts cannot read it from storage. The refresh cookie restores it on reload.
 */
interface AuthState {
  accessToken: string | null;
  user: CustomerProfile | null;
  status: 'checking' | 'authenticated' | 'guest';
}

const initialState: AuthState = { accessToken: null, user: null, status: 'checking' };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    credentialsReceived(state, action: PayloadAction<AuthResponse<CustomerProfile>>) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.status = 'authenticated';
    },
    profileUpdated(state, action: PayloadAction<CustomerProfile>) {
      state.user = action.payload;
    },
    signedOut(state) {
      state.accessToken = null;
      state.user = null;
      state.status = 'guest';
    },
  },
});

export const { credentialsReceived, profileUpdated, signedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;
