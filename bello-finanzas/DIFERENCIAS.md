# Bello Finanzas vs. Raw Money

Mismo código y mismas funciones; los cambios de funcionalidad se hacen **en los dos**. Lo que cambia es solo la cara:

| Qué | Raw Money | Bello Finanzas |
|---|---|---|
| Nombre / claves de almacenamiento | `Raw Money`, `midinero.*`, `rawmoney.*` | `Bello Finanzas`, `bello.*` |
| Diseño y tipografía | vintage: papel con grano, sombras duras, Instrument Serif itálica + IBM Plex Mono | limpio y sobrio: Inter, superficies planas, bordes finos, sombras suaves, sin ASCII ni efectos líquidos (capa al final de `css/app.css`) |
| Paleta | ciruela, rosa, brote (`css/app.css`) | grises y azules (azul acero de acento); verde, ámbar y rojo claros; etiquetas y fichas cada una de un color |
| Logo | tigre enroscado (`js/logo.js`, `js/logo.js`) | pico de montaña con sol-moneda en un aro (`js/logo.js`) |
| Favicon / ícono iPhone | garrita de tigre | ajolote crema sobre azul (`favicon.svg`, `apple-touch-icon.png`, `index.html`) |
| Portada (`js/cover.js`) | flores y frutas en ASCII | cumbres, brújula y monedas en ASCII |
| Mascota (`js/mascot.js`, `img/ajolote.png`) | gatito 8 bits que camina y duerme | ajolote que nada; al tocarlo salen notas musicales; sonido opcional |
| Página de la mascota (`js/pet.js`) | Mi gato (sombreritos, juguetes, camita) | Mi ajolote (nombre, color, sonido); está en el menú «Mis reglas» |
| Mensajes | «Te pasaste por…» | «Puedes ajustar…», «Vas X por encima» (tono calmado del documento FinanzasMX) |
| Lema | tu dinero, sin drama | números claros, cabeza fría |
| Nube (`js/config.js`) | proyecto Supabase de Raw Money | vacío: hace falta un proyecto Supabase NUEVO (misma tabla, otra base) |

Todo lo demás (`js/store.js`, `calc.js`, `views.js`, `plan.js`, `forms.js`, `whatif.js` lógica, `goo.js`, `liquid.js`, `sync.js`, `app.js` lógica) es igual: al cambiar uno, se copia al otro.
Para no pisar la cara de cada app al copiar, los archivos que difieren solo en tema son `css/app.css` (colores), `js/logo.js`, `js/cover.js`, `js/config.js`, `js/mascot.js`, `js/pet.js`, `img/ajolote.png`, `favicon.svg`, `apple-touch-icon.png`, `index.html` (título y favicon). En `js/plan.js` y `js/views.js` solo difieren las frases suavizadas y el grupo del menú.

## Solo en Bello Finanzas (según FinanzasMX_Proyecto)

Raw Money no tiene nada de esto todavía; se agregó solo aquí (2026-12-07). El código nuevo vive en `js/mx.js` y se conecta con pocas líneas en `js/forms.js` (campos de moneda, tipo de ahorro y etiquetas), `js/views.js` (Inicio, filas de movimientos y menú) y `js/mascot.js`/`js/pet.js` (ajolote).

- **Inicio en 3 niveles:** disponible real (cuentas hoy menos pagos por venir), 4 indicadores (deuda total, ahorro total, gasto hormiga, % de ingreso comprometido) y hasta 3 consejos calmados.
- **Etiquetas propias** (contexto, valor personal, proyecto o meta, persona, estado), con colores, en el formulario de movimientos y una página con gasto por etiqueta.
- **Gasto hormiga:** compras chicas que se repiten, con tope editable (150 por defecto).
- **Ruta de deudas:** avalancha, bola de nieve y mixta con simulador de pago extra; une deudas y tarjetas.
- **Ahorro por tipos** (emergencia, meta, negocio, colchón, retiro, reinversión) y simulador de retiro.
- **Monedas** MXN, USD y CNY (se guarda el original y el equivalente en pesos; tipos de cambio editables a mano) e **importar/exportar CSV**.

Segunda tanda (2026-12-07, `js/mx2.js`): **Flujo de dinero** (Sankey de ingresos → bloques → categorías, con periodo de 1, 3, 6 o 12 meses), **Skyline de gastos** (barras isométricas por día, con vista de mapa de calor) y **Proyección** (12 meses con simulador de sliders: ingreso, recorte de gasto variable, pago extra y ajuste de saldo; marca «SIMULACIÓN» y línea punteada de lo real).

**Paleta viva** (2026-12-07): categorías, etiquetas, acentos y estados pasaron a colores saturados (azules + rojo, naranja, verde, violeta, rosa); las categorías guardadas se migran solas. El número del centro de las donas se ajusta a su hueco.

**Recto y compacto** (2026-12-07): bordes casi rectos (4–6 px), barras de dona sin puntas redondas, Inicio rehecho como panel de un pantallazo (6 indicadores arriba, 4 bloques en fila: gastos, presupuesto, próximos pagos y movimientos, y una franja de consejos). El menú de la izquierda ya no vuelve arriba al cambiar de sección.

Todavía sin hacer del documento: línea de tiempo, mapa de calor, red y mapa, modo simulación global, gamificación (fantasmitas, rachas), inversiones, módulo de negocio, notificaciones, PIN/biométrico, y los modos automáticos del dashboard.
