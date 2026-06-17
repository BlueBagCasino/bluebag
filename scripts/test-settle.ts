
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function test() {
  console.log("Checking users...");
  const { data: users, error: userError } = await admin.auth.admin.listUsers();
  if (userError || !users.users.length) {
    console.error("No users found.", userError);
    return;
  }
  const user = users.users[0];
  console.log("Testing with user:", user.id);

  console.log("Checking wallet...");
  const { data: wallet } = await admin.from('wallets').select('*').eq('user_id', user.id).single();
  if (!wallet) {
    console.log("No wallet found, creating...");
    await admin.from('wallets').insert({ user_id: user.id, balance_inr: 1000, balance_usd: 100, currency: 'USD' });
  }

  const betId = crypto.randomUUID();
  console.log("Placing bet", betId);
  
  const { data: betResult, error: betError } = await admin
    .from("bets")
    .insert({
      id: betId,
      user_id: user.id,
      game: "test",
      wager: 10,
      status: "pending",
    })
    .select("id")
    .single();
    
  console.log("Place bet result:", betResult, betError);
  
  console.log("Settling bet...");
  const { data: bet, error: getBetError } = await admin
    .from("bets")
    .select("id, user_id, wager, status")
    .eq("id", betId)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .single();
    
  console.log("Get bet result:", bet, getBetError);
}

test().catch(console.error);
