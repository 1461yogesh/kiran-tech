import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://yygzmcewblwuxovteqgz.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5Z3ptY2V3Ymx3dXhvdnRlcWd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMjQ5NjMsImV4cCI6MjEwNDgwMDk2M30.gXwPqOe59eKjvzdzyZYkp1iHM6YfPs_PiQ3Ug2kDi68';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage,
  },
});