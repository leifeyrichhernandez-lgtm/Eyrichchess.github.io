// Indsæt dine gratis nøgler fra Supabase -> Project Settings -> API
const SUPABASE_URL = "DIN_SUPABASE_URL_HER";
const SUPABASE_ANON_KEY = "DIN_SUPABASE_ANON_KEY_HER";

export const supabase = SUPABASE_URL.startsWith("http")
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// Standard ELO-beregning (K-faktor 32)
export function calculateNewElo(playerElo, opponentElo, score) {
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(playerElo + 32 * (score - expected));
}

// Log ind / Opret med brugernavn + adgangskode (bruger internt dummy-domæne så brugeren slipper for email)
export async function signUpUser(username, password) {
  if (!supabase) return { error: "Tilføj Supabase nøgler i supabase-client.js først." };
  const email = `${username.toLowerCase().trim()}@eyrichchess.local`;
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: error.message };

  await supabase.from("profiles").insert({
    id: data.user.id,
    username: username.trim(),
    elo: 1200,
    wins: 0,
    losses: 0,
    games_played: 0
  });
  return { user: data.user };
}

export async function loginUser(username, password) {
  if (!supabase) return { error: "Tilføj Supabase nøgler i supabase-client.js først." };
  const email = `${username.toLowerCase().trim()}@eyrichchess.local`;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { error: error.message } : { user: data.user };
}

export async function fetchLeaderboard() {
  if (!supabase) {
    return [
      { username: "MagnusDK", elo: 1840, games_played: 42, wins: 31 },
      { username: "EyrichMaster", elo: 1520, games_played: 19, wins: 12 },
      { username: "RookRoller", elo: 1200, games_played: 0, wins: 0 }
    ];
  }
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("elo", { ascending: false })
    .limit(50);
  return data || [];
}

export async function fetchTournaments() {
  if (!supabase) {
    return [
      { id: 1, title: "EyrichChess Weekend Blitz", time_control: "3+0", players_count: 14, status: "Åben" },
      { id: 2, title: "Søndags Rapid Cup", time_control: "10+0", players_count: 8, status: "Åben" }
    ];
  }
  const { data } = await supabase.from("tournaments").select("*").order("created_at", { ascending: false });
  return data || [];
}
