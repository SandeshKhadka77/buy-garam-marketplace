
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi, extractError } from '../../api/index.js';

const stored = JSON.parse(localStorage.getItem('pg_user') || 'null');

// Helper function to persist user data in localStorage for session persistence across refreshes.
const persist = (user) => localStorage.setItem('pg_user', JSON.stringify(user));

// Async Thunk: Logs in a user or seller and persists their session data.
export const login = createAsyncThunk('auth/login', async (creds, { rejectWithValue }) => {
  try {
    const { data } = await authApi.login(creds); // POST /api/users/login
    persist(data);
    return data;
  } catch (err) {
    // Passes our formatted error message to Redux so the UI can display via toast.error
    return rejectWithValue(extractError(err));
  }
});


export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.register(payload); // POST /api/users
    persist(data);
    return data;
  } catch (err) {
    return rejectWithValue(extractError(err));
  }
});


export const updateProfile = createAsyncThunk('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.updateProfile(payload); // PUT /api/users/profile
    
   // Merge updated profile data with existing session data to keep tokens intact
    const updated = { ...stored, ...data };
    persist(updated);
    return updated;
  } catch (err) {
    return rejectWithValue(extractError(err));
  }
});


const authSlice = createSlice({
  name: 'auth',
  initialState: { user: stored, loading: false, error: null },
  reducers: {
    // Synchronously clear user localstorage and React state entirely
    logout(state) {
      state.user = null;
      localStorage.removeItem('pg_user');
    },
    // Useful for dismissing the error modal specifically without side-effects
    clearError(state) {
      state.error = null;
    },
  },
  // "extraReducers" catch the lifecycle hooks broadcasted by our `createAsyncThunk` functions above
  extraReducers: (b) => {
    // Helper closures to avoid typing `state.loading = true` 3 times!
    const pending = (s) => { s.loading = true; s.error = null; };
    const fulfilled = (s, a) => { s.loading = false; s.user = a.payload; };
    const rejected = (s, a) => { s.loading = false; s.error = a.payload; };

    // Loop over each async action and rigidly attach their 3 core lifecycle states.
    [login, register, updateProfile].forEach((thunk) => {
      b.addCase(thunk.pending, pending)
       .addCase(thunk.fulfilled, fulfilled)
       .addCase(thunk.rejected, rejected);
    });
  },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;

