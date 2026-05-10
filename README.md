# Juego de tiro con arco

Calcula la velocidad de reacción y la precisión del jugador

## Tecnologías
Juego en HTML5. Puede usar frameworks y debe estar ordenado con un fichero package.json en la que pueda instalarse las dependencias e iniciar el juego (incluye lanzar el navegador con la página)

## Objetivo
Es un juego para enseñar a un chico de 10 años lo que puedes hacer.

## Dinámica de juego
Es un juego de tiro con arco con perspectiva First-person shooter estático. Se ve la diana "al fondo" y debe completar 3 tiros con 3 objetivos distintos que son combinaciones de los 5 círculos concéntricos de una diana con sectores radiales (4 cuartos). Se muestra un "cursor" que simula dónde irá la flecha, mostrando siempre al jugador el objetivo, por ejemplo, círculo verde, zona inferior derecha. y cuando el cursor pase por esa zona, el usuario debe pulsar la tecla espacio y se calculará el tiempo de reacción. Si no pulsa, ese tiro es fallido.
El tiempo que el cursor se mueve por la zona (debe moverse durante un tiempo dentro de la zona, con desplazamientos pequeños simulando el "apuntar" del jugador) debe estar entre 1 y 2 segundos. Se deben generar posiciones aleatorias, en las que el jugador si no coincide con su zona no disparará hasta que aparezca su zona, entre 1 y 10.
Si pulsa cuando no sea su zona objetivo también fallará.

## Puntuaciones
Guarda una tabla de resultados de cada jugador, sus mejores puntuaciones. Lo importante es la velocidad de reacción, pero también la precisión (que "acierte los 3 tiros y no que no pulse en alguno o se equivoque) Haz un algotitmo para medirlo.

Cuando el jugador mejoré su mejor resultado anterior, "dispara unos confetis" (efecto HTML)