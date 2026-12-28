# La Carrera

Juego de fútbol latinoamericano en el navegador. **Cada persona es un jugador de fútbol**: lo crea, entrena todos los días, cobra un sueldo, se compra cosas y va subiendo de división con ofertas de clubes mejores. Hay **una fecha por día a las 21:00 de Argentina**, con partidos en vivo.

Es un juego hermano de [La Comisión](https://github.com/leoridao2020/la-comision), pero separado: tiene su propio repositorio, su propio proyecto de Firebase y su propio sitio.

> **Estado:** primera versión jugable en **modo local** (sin servidor). Todo se guarda en el navegador de cada uno. Todavía no hay modo online.

## Cómo probarlo

Abrí `index.html` en el navegador. Si lo abrís como archivo y no carga, levantá un servidor simple en la carpeta del juego y entrá a `http://localhost:8000`:

```
python3 -m http.server 8000
```

En ⚙️ (modo prueba) podés jugar fechas sin esperar a las 21:00 y sumar "jugadores de prueba" que simulan otras personas.

## Cómo es el juego

- **11 países** (Argentina, Brasil, México, Colombia, Uruguay, Chile, Paraguay, Ecuador, Perú, Bolivia y Venezuela), cada uno con **Primera, Segunda y Tercera División de 20 clubes**. Todos los clubes y los jugadores de la IA son inventados.
- Temporada de **38 fechas** (ida y vuelta). Suben 2 y bajan 2.
- **Tu jugador:** nombre, país, posición, punto fuerte, número y aspecto. Empieza en Tercera con nivel 45. No envejece.
- **Cada día:** entrenás un atributo (cuanto más alto está, más cuesta subirlo) o descansás para recuperar energía.
- **Titulares (4-3-3 fijo):** una persona que entró en los últimos 2 días juega siempre antes que un jugador de la IA de su puesto. Entre personas, juega la de mejor nivel.
- **Club inicial:** lo elige el juego. Es el club de Tercera que ya tenga más personas y todavía tenga lugar en tu puesto, así los planteles se van llenando de gente.
- **Sueldo** por fecha según la división y tu nivel, más premios por goles, asistencias, victorias y por ser la figura.
- **Tienda:** botines (suman nivel en los partidos), entrenador personal y nutricionista (se pagan por fecha), kinesiólogo, masajes y cosas de prestigio (moto, auto, casa…). **Todo es plata del juego, nunca plata real.**
- **Ofertas:** en la mitad y al final de cada temporada, los clubes mejores (de tu división o de la de arriba) te ofrecen contrato si sos mejor que su titular de la IA en tu puesto. Tenés 3 días para decidir.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página del juego (pantallas y modo local). |
| `motor.js` | El motor: crea las ligas, aplica las acciones, juega las fechas. Es determinista y funciona igual en el navegador y en Node. |
| `tools/prueba.js` | Prueba del motor: juega dos temporadas con 30 personas simuladas (`node tools/prueba.js`). |

## Cómo va a funcionar online (plan para cuidar las lecturas)

El objetivo es **menos de 50.000 lecturas de Firestore por día**.

- Cada país es **un solo documento "foto"** (unos 160 KB) con sus clubes, jugadores, tablas y la última fecha.
- Cada persona lee **2 documentos**: la foto de su país y su propio documento de acciones. Son unas 5 a 10 lecturas por persona por día.
- Entrenar, descansar o comprar **escribe solo en tu propio documento**. El juego te muestra el resultado al instante porque el cálculo es el mismo que va a hacer el robot.
- A las 21:00 un **robot de GitHub Actions** lee las fotos y las acciones del día, juega la fecha con `motor.js` y publica las fotos nuevas.
- El partido en vivo se calcula en el teléfono de cada uno a partir de la foto, así que no gasta lecturas.
