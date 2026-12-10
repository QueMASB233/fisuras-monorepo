export function timeAgo(iso: string): string {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'hace un momento';
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60);
    return m === 1 ? 'hace 1 min' : `hace ${m} min`;
  }
  if (seconds < 86_400) {
    const h = Math.floor(seconds / 3600);
    return h === 1 ? 'hace 1 h' : `hace ${h} h`;
  }
  const d = Math.floor(seconds / 86_400);
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}

export function haptic(ms = 10) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sin háptica */
  }
}

export function authErrorMessage(error: { message: string; code?: string }): string {
  const code = (error.code ?? '').toLowerCase();
  const message = error.message.toLowerCase();
  if (code === 'anonymous_provider_disabled' || message.includes('anonymous sign-ins are disabled')) {
    return 'Entrar sin cuenta está apagado. En Supabase activa Authentication → Sign In / Providers → Allow anonymous sign-ins.';
  }
  if (code === 'email_address_not_authorized' || message.includes('not authorized')) {
    return 'Supabase rechazó el correo. En Authentication → Email apaga Confirm email y crea la cuenta otra vez.';
  }
  if (code === 'email_not_confirmed' || message.includes('not confirmed')) {
    return 'El email no está confirmado. Apaga Confirm email y, en Users, confirma el usuario o créalo de nuevo con Auto Confirm.';
  }
  if (code === 'invalid_credentials' || message.includes('invalid login') || message.includes('invalid credentials')) {
    return 'Email o contraseña incorrectos';
  }
  if (code === 'email_exists' || code === 'user_already_exists' || message.includes('already registered') || message.includes('user already')) {
    return 'Ese email ya está registrado';
  }
  if (code === 'email_address_invalid') return 'Usa un email real. Supabase rechaza dominios de prueba.';
  if (code === 'weak_password' || message.includes('password')) return 'La contraseña debe tener al menos 6 caracteres';
  if (code === 'email_provider_disabled' || code === 'signup_disabled') return 'El registro con email está apagado en Supabase.';
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') return 'Demasiados intentos. Espera un momento.';
  if (message.includes('failed to fetch') || message.includes('network')) return 'Sin conexión. Revisa tu red o la configuración.';
  return 'No se pudo completar. Intenta de nuevo.';
}

export function reportErrorMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('límite') || m.includes('limite')) return 'Límite de reportes alcanzado. Intenta más tarde.';
  if (m.includes('title')) return 'El título debe tener entre 3 y 120 caracteres';
  if (m.includes('lat') || m.includes('lng') || m.includes('ecuador')) return 'La ubicación está fuera de Ecuador';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sin conexión. No se publicó el reporte.';
  return 'No se pudo publicar el reporte. Intenta de nuevo.';
}

export function readFlag(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeFlag(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* modo privado */
  }
}
