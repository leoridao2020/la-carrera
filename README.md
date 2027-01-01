# La Plantilla

**Jugá en https://laplantilla.net.ar**

Juego de fútbol latinoamericano en el navegador con **dos formas de jugar** en el mismo mundo:

- **Jugador**: entra gratis a un club de Tercera o Cuarta, entrena todos los días para poder jugar, cobra un sueldo, se compra cosas y va subiendo con ofertas de clubes mejores.
- **DT**: compra un club con plata real (**Segunda US$ 20, Tercera y Cuarta US$ 10**), le pone nombre, escudo y camiseta, elige el equipo, ficha jugadores y maneja la caja.

Hay **una fecha por día a las 22:00 de Argentina**, con partidos en vivo.

Es un juego hermano de [La Comisión](https://github.com/leoridao2020/la-comision), pero separado: tiene su propio repositorio, su propio proyecto de Firebase y su propio sitio.

> **Estado:** se juega **online** cuando la página la sirve el servidor en Cloudflare (cuentas con correo y clave, mundo compartido, chat y avisos). Si se abre sin servidor (el archivo suelto o una vista previa), funciona en **modo local** para probar.


### Novedades
- **⚽ Partido animado:** cancha dibujada con la última jugada (la pelota va al arco, al palo, afuera o a las manos del arquero), relato con frases de relator, estadísticas en vivo y el celular vibra con los goles de tu club. También en el amistoso.
- **🤜 Contra amigos:** desafíos entre DTs del mismo país (se juegan al aceptar, el que gana suma 500 hinchas, y se puede ver el partido), duelo de penales entre jugadores (5 cada uno con el minijuego, sin apuestas; el que gana suma 300 seguidores) y torneo relámpago de fin de semana (hasta 8 clubes con DT; sábado 22 h cuartos y semis, domingo la final; premio para la caja y 1.500 hinchas).
- **📰 Historia de la temporada:** rumores de pases tres fechas antes de las ofertas, jugador de la fecha del país en la portada y perfil público con link (laplantilla.net.ar/#perfil-país-número).
- **👕 Tienda de estilo:** botines dorados, festejos de gol que salen en el partido, marco de campeón y nombre dorado en la Tribuna (solo para lucirse, no dan ventaja), pagando con Mercado Pago o a mano. Y gratis: más peinados, caras y detalles para el jugador, que se pueden cambiar cuando quieras.
- **🎙️ Prensa y 📰 diario:** después de un partido importante (clásico, goles, figura, goleada, debut) te hace una pregunta la prensa: humilde, confiado o picante (suma seguidores; lo picante se paga si perdés). El diario de la liga (pestaña Liga) junta titulares automáticos (clásicos, batacazos, goleadas, hat-tricks) y las frases de la gente.
- **🎯 Entrenar jugando:** al entrenar hay un minijuego de 3 intentos según el puesto (penales, atajar o cruces); cada acierto suma un 5% más. También se puede entrenar rápido.
- **🎖️ Medallas, 🏆 premios de Latinoamérica y 🏛️ Salón de la Fama:** 16 medallas en Carrera; al terminar cada temporada se eligen el Jugador del Año y el Botín de Oro de toda Latinoamérica (premio de 20.000 y 5.000 seguidores) y quedan en el Salón de la Fama, junto con las leyendas (150.000 seguidores).
- **📋 DT:** camino del club con momentos a pantalla completa (compra, primera victoria, clásico, ascenso, campeonato), charla del entretiempo que cambia el segundo tiempo, hinchada que crece con los resultados y suma entradas, y capitán del equipo.
- **🤝 Negociar y el puesto:** en las ofertas de la IA se puede pedir +20% de sueldo o más temporadas (si no aceptan, retiran la oferta); comparación con quien pelea tu puesto; y si pasás 3 fechas sin jugar, un representante te busca clubes donde ser titular.
- **🎉 Fecha de gala, 🔮 prode y ✅ misiones:** las fechas 10, 20 y 30 pagan premios y seguidores dobles; antes de cada fecha se pronostica la división, gratis y sin apostar nada (300 de plata del juego por acierto, con ranking de la temporada); y cada fecha trae 3 misiones con premio.
- **🪜 Camino a la cima (jugador):** al crear el jugador elegís tu **sueño** (jugar en Primera, ir a la Selección, ser el goleador o ser ídolo de tu club) y en Mi jugador ves la **escalera** Cuarta → Tercera → Segunda → Primera → Exterior → Selección → Leyenda con lo que te falta. Los momentos grandes (debut, primer gol, hat-trick, goles 50/100, ascenso, campeonato, primer partido en Primera, Selección, pase al exterior, ídolo, sueño cumplido) se festejan **a pantalla completa** con imagen para compartir.
- **⚡ Momento clave:** en el primer tiempo, a cada persona que juega le toca una jugada para decidir ella (atacando: al ángulo, cruzado o pasarla; defendiendo o atajando: otras opciones). Sale mejor cuanto más nivel tenga comparado con el rival; si no decide a tiempo, decide la máquina. También en el amistoso.
- **📱 Fama y sponsors:** los seguidores suben jugando, con goles, asistencias, siendo figura y ganando clásicos (en Primera vale 4 veces más) y bajan un poco si no jugás. Con más fama llegan sponsors personales que pagan por fecha (plata del juego).
- **📖 Mi historia:** la línea de tiempo de la carrera en la pestaña Carrera.
- **🟥 Tarjetas:** la segunda amarilla es roja, el equipo queda con uno menos y el expulsado se pierde la fecha siguiente. **📊 Resumen del partido** con estadísticas y la nota de cada jugador.
- **Aviso de gol en vivo:** al jugador le llegan sus goles y al cuerpo técnico los de su club, justo cuando pasan en la transmisión, y a todos el resultado final (con la calificación).
- **🏆 Ranking de personas** (pestaña Liga): nivel, goles, figuras y DTs, de tu país o de toda Latinoamérica. Se arma cada 10 minutos.
- **🤝 Invitar amigos:** cada uno tiene su link (laplantilla.net.ar/#invita-código). Cuando el amigo juega 3 partidos (o compra su club), los dos ganan un premio en plata del juego (5.000 al jugador o 20.000 a la caja del club). Máximo 10 invitaciones premiadas por persona.
- **⚽ Amistoso de práctica** y **📸 imagen para compartir** el partido en historias.

## Cómo probarlo

Abrí `index.html` en el navegador. Si lo abrís como archivo y no carga, levantá un servidor simple en la carpeta del juego y entrá a `http://localhost:8000`:

```
python3 -m http.server 8000
```

En ⚙️ (modo prueba) podés jugar fechas sin esperar a las 22:00, sumar "jugadores de prueba" que simulan otras personas y crear también un DT (o un jugador) en otro país. Con los botones de arriba cambiás entre los dos.

## Cómo es el juego

- **11 países** (Argentina, Brasil, México, Colombia, Uruguay, Chile, Paraguay, Ecuador, Perú, Bolivia y Venezuela), cada uno con **Primera, Segunda, Tercera y Cuarta División de 20 clubes**. Todos los clubes y los jugadores de la IA son inventados.
- Temporada de **38 fechas** (ida y vuelta). **Suben 4 y bajan 4.**
- **Partido en dos tiempos:** el primero arranca a las 22:00 y el segundo 10 minutos después. En el entretiempo, el DT o su ayudante puede cambiar la formación y hacer hasta 5 cambios.
- **Tu jugador:** nombre, país, posición y aspecto. Repartís **5 puntos** entre tus atributos y el número de camiseta te lo da el club al azar. Empieza en Tercera o Cuarta con nivel 45. No envejece. **Segunda, Tercera y Cuarta tienen el mismo nivel** (la IA anda por 46); para llegar a Primera hay que ser muy bueno (ahí la IA anda por 70).
- **Cada día:** entrenás un atributo (cuanto más alto está, más cuesta subirlo) o descansás para recuperar energía (ese día no jugás).
- **Para jugar hay que entrenar ese día:** la fecha es todos los días a las 22:00 y juegan los que entrenaron ese día. Una persona que no entrenó solo juega si en su puesto no queda nadie más disponible (entra la mejor). En los clubes sin DT, la IA pone a los mejores de cada puesto (4-3-3), personas o no. En los clubes con DT, decide el DT.
- **Club inicial:** al crear el jugador te llegan **3 ofertas** de clubes de Tercera o Cuarta (con sueldo, personas en el plantel y chances de ser titular) y elegís una. La primera siempre es del club que ya tiene más personas, así los planteles se van llenando de gente.
- **Novedades:** después de cada fecha te cuenta cómo jugaste (titular o no, calificación, goles) o por qué no jugaste. En el partido en vivo ves los dos equipos: quiénes están en la cancha y quiénes en el banco.
- **Copa nacional:** los 80 clubes de cada país por eliminación directa (con penales si empatan), a las **19:00**, en los días de las fechas 3, 8, 13, 18, 23, 28 y 33. Los clubes con DT cobran premio por cada ronda que pasan.
- **Clásicos:** cada club tiene un rival de toda la vida; ganar el clásico paga premio doble.
- **Racha:** cada 7 días seguidos entrenando, un premio en plata.
- **Entrenamiento en equipo:** si 5 o más personas del club entrenan el mismo día, todos suman un 10% extra.
- **Especialidades:** a nivel 55 y 65 se desbloquean (dos por posición, por ejemplo Definidor o Muralla) y se notan en el partido.
- **Objetivos de la temporada:** el club te pone dos metas (partidos jugados y goles, asistencias o veces figura); por cada una que cumplas cobrás un premio.
- **Equipo ideal:** de cada fecha y de la temporada, en cada división (en "Liga").
- **Premios de fin de temporada:** goleador, mejor jugador y equipo ideal de cada división. Quedan en tu perfil y suman prestigio.
- **Copa de Selecciones:** al terminar cada temporada, la selección de cada país (sus mejores personas, completada con la IA de Segunda) juega una copa de eliminación directa con las 8 mejores.
- **Sueldo** por fecha según la división y tu nivel, más premios por goles, asistencias, victorias y por ser la figura.
- **Tienda:** botines (suman nivel en los partidos), entrenador personal, nutricionista y **representante** (más ofertas y mejores sueldos; se pagan por fecha), kinesiólogo, masajes, bebida isotónica, video análisis (entrenás 25% más ese día), sesión de fotos y community manager (seguidores), donaciones para el barrio (prestigio y seguidores) y lujos (desde una bici hasta una isla privada). Cada fecha hay una **oferta** con 30% menos y se ve tu colección. **Todo es plata del juego, nunca plata real.**
- **Ofertas:** en la mitad y al final de cada temporada (con representante, también en las fechas 10 y 29) te ofrecen contrato los clubes de la IA **donde serías titular** (tu nivel supera al peor titular de tu puesto). Hay de todo: **⬆️ un club más grande**, **↔️ uno de tu nivel**, **⬇️ uno más chico para jugar seguro** y **🌎 uno de otro país** (de tu misma división o una arriba o abajo). Si aceptás la del exterior, te mudás a la liga de ese país con todo lo tuyo (plata, nivel, historia); no se puede ir a un país donde sos DT o ayudante. Los DTs te pueden ofertar cuando el mercado está abierto.

### DT
- **Comprar un club se paga con plata real**, una sola vez: **Segunda US$ 20, Tercera y Cuarta US$ 10**. Los clubes de **Primera no se venden**: la meta es llegar ascendiendo, y si el club llega a Primera, el DT lo sigue manejando. Si un club de Primera baja a Segunda, ya se puede comprar. Si un DT compra otro club, deja el anterior (no se devuelve lo pagado). En el modo local el pago es de prueba; online se va a cobrar con Mercado Pago.
- Al comprar el club tiene **una edición gratis** del **nombre**, la **sigla**, los **colores**, la **camiseta** y el **escudo** (forma, diseño y símbolo). Después, **cada edición cuesta US$ 5** e incluye los diseños **premium** (camisetas degradé, cuadros, V cruzada y bastones finos; escudos hexágono y antiguo; símbolos trofeo, llama, ancla, castillo y tres estrellas). No se permiten nombres de clubes reales ni malas palabras.
- **Caja del club:** entra plata de sponsor, entradas (de local), premios por ganar y un extra por cada persona titular; sale en sueldos. Ser campeón o ascender da un premio grande para la caja. Si la caja queda en rojo 5 fechas seguidas, el DT pierde el club.
- **Obras:** centro de entrenamiento (sus jugadores entrenan mejor), cuerpo médico (menos lesiones) y estadio (más plata de entradas). Cuestan más en las divisiones de arriba.
- **Equipo:** elige la **formación** (4-3-3, 4-4-2, 3-5-2, 4-5-1, 5-3-2, 3-4-3 o 5-4-1), los 11 titulares (tienen que respetar la formación) y la táctica (defensiva, equilibrada u ofensiva). Si nadie del cuerpo técnico entra en una semana, el equipo se arma automático.
- **Cancha para mover jugadores:** en el equipo y en el entretiempo, tocás un jugador y después otro (o un lugar vacío, o "Mandarlo al banco") para cambiarlos; en la compu también se pueden arrastrar. Un jugador fuera de su puesto se ve **en rojo** y juega con **5 puntos menos**. Al cambiar la formación siguen los mismos once: los cambios los hace el DT o el ayudante (solo un lesionado se reemplaza solo si no lo cambian).
- **Ayudantes de campo:** el DT dueño crea un link de invitación (uno por persona, vence en 7 días, máximo 2 ayudantes). Solo se entra con ese link. El ayudante puede elegir formación, titulares y táctica, y manejar el mercado; comprar o dejar el club, cambiarle el nombre y hacer obras es solo del dueño.
- **Mercado de pases** (abierto en las primeras 6 fechas y en las 6 que siguen a la mitad): ofertas a personas (sueldo y de 1 a 3 temporadas), compra de jugadores de la IA **de tu división o de las de abajo**, jugadores libres **de tu nivel** gratis, y venta: ponés un jugador en venta y al instante te llegan **3 ofertas de clubes de la IA de tu misma división**.
- **Cláusula:** para llevarse a una persona con contrato en un club con DT hay que pagar 40 sueldos.
- **Protección del jugador:** si un DT deja en el banco 3 fechas seguidas a una persona que entrena, esa persona se puede ir gratis.
- Una misma persona puede ser jugador y DT, pero en **países distintos**, para que nadie se fiche a sí mismo.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página del juego (estructura y estilos). |
| `juego.js` | Las pantallas y el modo local. |
| `motor.js` | El motor: crea las ligas, aplica las acciones, juega las fechas. Es determinista y funciona igual en el navegador y en Node. |
| `tools/prueba.js` | Prueba del motor: juega dos temporadas con 30 personas simuladas (`node tools/prueba.js`). |
| `worker/` | El servidor en Cloudflare. |
| `tools/consumo.js` | Simulación del consumo en Cloudflare. |
| `tools/publicar.sh` | Lo que corre el robot para publicar. |
| `tools/prueba-dt.js` | Prueba de los DTs: compra, nombre, fichajes, cláusula, banco, caja y temporada (`node tools/prueba-dt.js`). |

## Online en Cloudflare

| Parte | Qué hace |
|---|---|
| **Worker** (`worker/index.js`) | Sirve la página y la API: cuentas, ligas, acciones, pagos, chat y avisos. |
| **Durable Object por país** (`worker/liga.js`) | Guarda la liga de ese país, aplica al instante lo que hace cada persona y juega sola la copa (19 h), la liga (22 h) y el segundo tiempo (10 minutos después). |
| **D1** (`migrations/`) | Cuentas (la clave se guarda cifrada), roles, chat del vestuario, avisos y pagos. |
| **Cron** | A las 20 h avisa a quien no entrenó; a la madrugada juega la Copa de Selecciones cuando terminó la temporada. |

- **Pagos con Mercado Pago**, como en La Comisión: el servidor crea el link de pago, Mercado Pago avisa cuando se aprueba y el club (o la edición) se entrega al instante. Si ya no se puede entregar (por ejemplo, otro compró ese club), devuelve la plata sola. Sin el token de Mercado Pago, funciona en **modo prueba** (no cobra).
- **Avisos al celular**: el servidor manda un "toque" y el celular pregunta cuál es el aviso. En iPhone funcionan con la app instalada.
- **Consumo**: `node tools/consumo.js` simula cuánto se usa según la cantidad de gente. La liga tiene una caché de 30 segundos en Cloudflare, el celular pregunta cada 60 segundos (15 durante el partido) y no pregunta nada con la app cerrada. Con 2.000 personas activas por día entra en el plan de US$ 5.

### Probarlo en la compu
```
npm install
npx wrangler d1 migrations apply la-plantilla --local
npm run local
```
y entrar a `http://localhost:8787`. Hace falta un archivo `.dev.vars` con `SECRETO="algo"` (y `PRUEBA="1"` para poder adelantar el reloj).

### Publicarlo (lo hace el robot de GitHub)
El robot "Publicar en Cloudflare" (`.github/workflows/cloudflare.yml`) corre las pruebas y publica cada vez que hay cambios en `main`. Crea solo la base de datos y los secretos que falten. Necesita en GitHub (Settings → Secrets and variables → Actions):
- `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` (obligatorios).
- `MP_ACCESS_TOKEN` (opcional): el token de Mercado Pago. Con él, los pagos se cobran de verdad.
- Variables opcionales con los precios en pesos: `PRECIO_CLUB` (Tercera y Cuarta), `PRECIO_CLUB_SEGUNDA` y `PRECIO_EDICION`.
