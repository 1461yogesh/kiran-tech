import { supabase } from './supabaseClient.js';

function getRelativeBase() {
  const isSub = window.location.pathname.replace(/\/$/, '').split('/').filter(Boolean).length > 0 && 
                !window.location.pathname.endsWith('index.html');
  return isSub ? '../' : './';
}

export async function getCurrentUserProfile() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error) {
      console.warn('Profile fetch note:', error.message);
      return {
        id: session.user.id,
        email: session.user.email,
        name: session.user.user_metadata?.name || session.user.email.split('@')[0],
        company: session.user.user_metadata?.company || '',
        phone: session.user.user_metadata?.phone || '',
        role: 'customer'
      };
    }
    return { ...profile, email: session.user.email };
  } catch (err) {
    console.error('Profile fetch error:', err);
    return null;
  }
}

export async function requireAuth() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    const base = getRelativeBase();

    if (error || !session) {
      const currentLoc = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`${base}login/?redirect=${currentLoc}`);
      return null;
    }

    document.body.classList.remove('auth-pending');

    supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === 'SIGNED_OUT' || !currentSession) {
        window.location.replace(`${base}login/`);
      }
    });

    return session;
  } catch (err) {
    console.error('requireAuth exception:', err);
    window.location.replace(`${getRelativeBase()}login/`);
    return null;
  }
}

export async function requireAdmin() {
  try {
    const session = await requireAuth();
    if (!session) return null;

    const profile = await getCurrentUserProfile();
    const base = getRelativeBase();

    if (profile?.role !== 'admin') {
      window.location.replace(`${base}dashboard/`);
      return null;
    }

    return { session, profile };
  } catch (err) {
    console.error('requireAdmin exception:', err);
    window.location.replace(`${getRelativeBase()}dashboard/`);
    return null;
  }
}

export async function redirectIfAuthenticated() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const base = getRelativeBase();

    if (session) {
      const params = new URLSearchParams(window.location.search);
      const redirectTarget = params.get('redirect');
      if (redirectTarget) {
        window.location.replace(decodeURIComponent(redirectTarget));
      } else {
        window.location.replace(`${base}dashboard/`);
      }
      return;
    }

    document.body.classList.remove('auth-pending');
  } catch (err) {
    console.error('Session guard error:', err);
    document.body.classList.remove('auth-pending');
  }
}

export async function requireRecoverySession() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const hasRecoveryTokens = window.location.hash.includes('type=recovery') || 
                            window.location.search.includes('code=');
    const base = getRelativeBase();

    if (!session && !hasRecoveryTokens) {
      window.location.replace(`${base}forgot-password/`);
      return;
    }

    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        window.location.replace(`${base}login/`);
      }
    });

    document.body.classList.remove('auth-pending');
  } catch (err) {
    console.error('Recovery validation error:', err);
    window.location.replace(`${getRelativeBase()}forgot-password/`);
  }
}

export async function signInUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: password,
  });
  if (error) throw error;
  return data;
}

export async function signUpUser(email, password, metadata = {}) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: password,
    options: {
      data: {
        name: metadata.name?.trim() || '',
        company: metadata.company?.trim() || '',
        phone: metadata.phone?.trim() || '',
        role: 'customer'
      }
    }
  });
  if (error) throw error;
  return data;
}

export async function sendPasswordReset(email) {
  const redirectTarget = `${window.location.origin}/update-password/`;
  const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: redirectTarget,
  });
  if (error) throw error;
  return data;
}

export async function updateUserPassword(newPassword) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const base = getRelativeBase();
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch (err) {
    console.error('Sign-out error:', err.message);
  } finally {
    window.location.replace(`${base}index.html`);
  }
}