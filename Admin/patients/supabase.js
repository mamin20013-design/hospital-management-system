const SUPABASE_URL = "https://cofdwlhuouqwcdjmsafd.supabase.co";

const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNvZmR3bGh1b3Vxd2Nkam1zYWZkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc3ODUxNzAsImV4cCI6MjA5MzM2MTE3MH0.kWCoufHKzFPFeKMTXOb7G7QSF6yHXnl1KgXHuqf75S8";

const supabaseClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);