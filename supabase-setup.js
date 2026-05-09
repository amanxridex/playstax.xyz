import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const supabaseUrl = 'https://pfppxsepoywnkkaxkrsy.supabase.co'
const supabaseKey = 'sb_publishable_suauoZvVKrIrlTPvJgte6g_01PlQc5D'
const supabase = createClient(supabaseUrl, supabaseKey)

export { supabase };
