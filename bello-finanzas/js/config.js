/* ===== Bello Finanzas · configuración de nube (Supabase) =====
   Vacío a propósito: Bello Finanzas NO comparte la nube de Raw Money (cada usuario tiene una sola fila en la
   tabla finanzas_state y se pisarían los datos). Funciona solo en este navegador (localStorage).
   Para activar la nube: crea un proyecto Supabase NUEVO, corre supabase-setup.sql y pega aquí la URL y la publishable key. */
window.SUPABASE = {
  url: '',
  anonKey: '', // publishable key (pública por diseño)
  email: '', // correo precargado en el formulario de inicio de sesión
};
