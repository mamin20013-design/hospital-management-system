const SUPABASE_URL =
  'https://cofdwlhuouqwcdjmsafd.supabase.co';

const SUPABASE_ANON_KEY =
  'sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0';

const supabaseClient =
  supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

let allBills = [];