# BTC Watcher v1.0 — Bluepaper: Filosofía y Guía Práctica

**Un tablero minimalista, local y sin sesgo de futuro para evaluar si hoy conviene comprar Bitcoin, sincronizar tu fecha DCA y llevar tu bitácora privada de compras.**
*Modelo `v1.0` · Ejecución 100 % local en PC (con respaldo diario estático opcional en GitHub Pages)*

---

## La Idea Central

Al invertir en Bitcoin casi siempre surge la misma pregunta práctica:
> *"Tengo un dinero disponible hoy (por ejemplo, `\$1,000`). ¿Compro todo ahora, entro solo con una parte o mejor espero?"*

**BTC Watcher `v1.0`** sustituye las corazonadas y el ruido visual por una lectura clara basada en tres piezas:

1. **Un puntaje de `0` a `100`:** cerca de `0` refleja mercado frío y zona de oferta; cerca de `100` refleja euforia y riesgo elevado.
2. **Asesor con fecha de compra DCA sincronizada:** funciona en modo **`Capital hoy`** (divide tu dinero disponible entre compra inmediata y reserva semanal, sin pedir nunca más del 100 %) y en modo **`Ahorro mensual`** (modula una cuota recurrente), ambos alineados con tu **Fecha de compra DCA**.
3. **Mi bitácora privada de compras DCA:** registra compras pasadas o de hoy, edita o reordena tus entradas manualmente o por fecha, y calcula tu precio promedio y rendimiento real frente al precio en vivo.

---

## 1. Cómo Leer el Panel Principal

Debajo del medidor semicircular (`0–100`) aparecen cuatro lecturas en lenguaje cotidiano:

- **Precio actual:** cotización diaria en vivo de Bitcoin en USD.
- **Precio justo histórico:** referencia central estimada por la curva de largo plazo desde 2009.
- **Certeza del puntaje (`Alta` / `Media` / `Baja`):** indica si los 4 indicadores apuntan al mismo diagnóstico. Si discrepan más de `35 puntos`, la certeza pasa a **Baja** y el sistema recorta automáticamente a la mitad la compra sugerida.
- **Tendencia semanal (`Alcista` / `Bajista`):** comprueba los últimos 2 cierres semanales (domingos) frente al promedio de 200 días (`MM200`) o `STH Realized Price`. Si ambos cerraron por debajo, se marca como **Bajista**, modera la entrada inmediata y bloquea lecturas de euforia alcista.

---

## 2. Los 4 Indicadores Independientes

| Peso | Indicador en el panel | Qué mide | Qué ves en su tarjeta |
| :---: | :--- | :--- | :--- |
| **35%** | **Valor de largo plazo** *(Power Law)* | Distancia del precio frente a la curva log-log de adopción desde 2009 (7 zonas históricas). | Zona actual · Precio justo hoy · Diferencia (%) |
| **35%** | **Ganancias de los hodlers** *(NUPL)* | Ganancias o pérdidas latentes agregadas en la red on-chain (`CoinMetrics` / `BGeometrics`). Si falla la fuente, se pausa y los otros 3 pilares pasan a `54% / 31% / 15%`. | Balance promedio · Sentimiento · Riesgo de ventas |
| **20%** | **Precio vs últimos meses** *(MM200 / STH)* | Estiramiento frente al costo reciente (`STH Realized Price`, con respaldo automático a la media móvil de 200 días si el dato gratuito supera 4 días de retraso). | Promedio 200 días · Posición hoy · Temperatura |
| **10%** | **Ciclo del Halving (4 años)** | Avance exacto dentro del ciclo de `210,000 bloques` (`mempool.space` o tu nodo local `BTC_RPC_URL`). Pico estadístico en `28%`, suelo cerca del `78%`. | Etapa actual · Último recorte · Próximo recorte |

### Cero sesgo de futuro (*Anti-retrofitting*)
Cada fecha histórica se calcula estrictamente con datos `<= t`, promediando un **50 % de percentil histórico expansivo completo** y un **50 % de percentil móvil de los últimos 8 años (`2,920` días)**.

---

## 3. Asesor de Compra y Fecha de Compra DCA

La **Fecha de compra DCA** vive en la cabecera del asesor (con botón rápido **`Hoy`**) y se sincroniza al instante con ambos modos:

- **Si la fecha coincide con hoy:** marca `Coincide con hoy` en verde, alinea **`Comprar hoy`** en `Capital hoy`, confirma el día de compra en `Ahorro mensual` y proyecta las fechas exactas de las compras semanales de la reserva.
- **Si eliges una fecha futura:** indica cuántos días faltan, cambia la compra a esa fecha y desplaza el calendario de la reserva a partir de ese día.

| Riesgo (`0–100`) | Fase | Capital hoy (Normal / Tendencia bajista) | Ahorro mensual |
| :---: | :--- | :--- | :--- |
| **`0 – 20`** | Capitulación · Valor extremo | `75%` hoy / **`50%` hoy** + resto en 4 compras semanales | **`2.5x`** · Compra agresiva |
| **`20 – 35`** | Acumulación | `40%` hoy / **`30%` hoy** + resto en 4 compras semanales | **`1.5x`** · Compra reforzada |
| **`35 – 55`** | Zona neutra · Expansión | `20%` hoy / **`15%` hoy** + resto en 6 compras semanales | **`1.0x`** · Cuota estándar |
| **`55 – 70`** | Mercado caliente | **`0%` hoy** · 100 % en liquidez esperando riesgo `< 50` | **`0.0x`** · Pausar y acumular caja |
| **`70 – 85`** | Sobrecompra · Euforia inicial | **`0%` hoy** *(si ya tienes BTC: retirar `5%–10%`)* | **`0.0x`** · Toma de ganancias |
| **`85 – 100`** | Extremo de ciclo | **`0%` hoy** *(si ya tienes BTC: retirar `15%–25%`)* | **`0.0x`** · Desriesgue fuerte |

---

## 4. Mi Bitácora Privada de Compras DCA

Integrada directamente debajo de los 4 indicadores:

- **Registrar compras pasadas o de hoy:** al seleccionar cualquier fecha desde 2011, el campo **Precio BTC** se autocompleta con el precio histórico real de ese día (editable a tu ejecución exacta). El botón **`Usar compra de hoy`** precarga la fecha de hoy, el precio en vivo y el monto sugerido.
- **Editar, mover y ordenar:** cada compra permite **`Editar`**, **`Eliminar`**, mover hacia arriba o abajo con **`↑` / `↓`** (o arrastrando la fila) y reacomodar automáticamente por fecha con **`Ordenar por fecha`** (o haciendo clic en la columna `Fecha`).
- **Métricas en vivo:** calcula **Total invertido**, **BTC acumulado**, **Precio promedio** y **Valor actual** con ganancia/pérdida en `%`.
- **Importar / Exportar CSV y privacidad local:** en local se persiste atómicamente en `data/my_dca_purchases.json`, excluido explícitamente en `.gitignore` para que tus montos personales nunca se publiquen en GitHub.

---

## 5. Arquitectura Local Rápida y Frenos de Seguridad

- **Arranque instantáneo (`< 0.2 s`) + descarga paralela:** precarga la última instantánea local (`data/dashboard_snapshot.json`) para renderizar sin pantallas en `--` y refresca los datos en vivo en segundo plano (*Stale-While-Revalidate*) consultando las APIs abiertas en paralelo.
- **Zonas de riesgo, registro diario y desglose técnico:** tabla limpia de 3 columnas (`Riesgo | Fase | Decisión`) junto al reloj de 210,000 bloques, registro diario inmutable en `data/history_v1.csv`, enlace desplegable **`+ Ver desglose técnico avanzado`**, **Tarjeta X (`1200×675 PNG`)** e idioma **`ES / EN`**.
- **Tres frenos estructurales:** tendencia semanal bajista (2 domingos bajo `MM200`/`STH`), recorte del `50%` por divergencia (`> 35 pts`) e histéresis de `±3 puntos`.

---

*Aviso metodológico: BTC Watcher `v1.0` es una herramienta cuantitativa educativa y personal de apoyo estadístico; no constituye asesoramiento financiero personalizado.*
