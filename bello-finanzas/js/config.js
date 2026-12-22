/* ===== Bello Finanzas · configuración de nube (Supabase) =====
   Vacío a propósito: Bello Finanzas NO comparte la nube de Raw Money (cada usuario tiene una sola fila en la
   tabla finanzas_state y se pisarían los datos). Funciona solo en este navegador (localStorage).
   Para activar la nube: crea un proyecto Supabase NUEVO, corre supabase-setup.sql y pega aquí la URL y la publishable key. */
window.SUPABASE = {
  url: 'https://ucdwdiqxhbutxlhlxfhv.supabase.co',
  anonKey: 'sb_publishable_TJG9OyzL90XS0taH2Ep02A_FdOJYMRf', // publishable key (pública por diseño)
  email: 'fergube09@gmail.com', // correo precargado en el formulario de inicio de sesión
};
