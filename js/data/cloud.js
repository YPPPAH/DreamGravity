// Cloud saves. Leave both empty and the game saves in the browser only, as before.
//
// To turn them on: create a project at supabase.com, run tools/supabase/schema.sql in its SQL editor,
// and paste the project's URL and its "anon" / "publishable" key here. That key is meant to be
// public: the rules in schema.sql are what keep each player to their own save.
export const CLOUD = {
    url: 'https://bjbwuigimaxpgrckblfp.supabase.co',
    anonKey: 'sb_publishable_fWEHEAGaZ7rK8V0sWbaqJQ_v9YsGyg9',
};
