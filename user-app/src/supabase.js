import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://jmjjymwiptspqskmztzq.supabase.co';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imptamp5bXdpcHRzcHFza216dHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU5NDQzNTQsImV4cCI6MjEwMTUyMDM1NH0.lfdkjcsukDE1rkZu0uDp04vJtNMCkCXcDwj2aP1ie_A';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
