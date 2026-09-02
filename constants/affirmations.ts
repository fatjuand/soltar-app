/**
 * Daily affirmations — gentle, non-religious, universal.
 * Rotate based on day of year.
 * These are NOT toxic positivity. They acknowledge struggle
 * while pointing toward agency and hope.
 */

export const DAILY_AFFIRMATIONS = [
  'Hoy elijo cuidarme, aunque sea un minuto.',
  'No necesito estar bien todo el tiempo.',
  'Mi cuerpo sabe sanar. Le doy el espacio.',
  'Cada respiración es una oportunidad de empezar de nuevo.',
  'Lo que siento es válido. Lo que hago por mí, también.',
  'Soltar no es rendirse. Es confiar.',
  'Estoy aquí. Eso ya es suficiente.',
  'El ruido no me define. Yo decido qué escucho.',
  'Hoy hay algo por lo que agradecer. Aunque sea pequeño.',
  'Mi camino no tiene que verse como el de nadie más.',
  'La calma no se busca. Se cultiva.',
  'Un día a la vez. Un sonido a la vez.',
  'Merezco los mismos minutos de paz que le doy a los demás.',
  'Lo difícil de hoy no borra lo que he logrado.',
  'Puedo sentir dolor y aún así avanzar.',
  'No tengo que entender todo para estar bien.',
  'Mi esfuerzo invisible cuenta.',
  'Hoy me permito no tener respuestas.',
  'Cada sesión es un acto de amor propio.',
  'Lo que solté ya no me pesa.',
  'Estoy creando espacio para algo nuevo.',
  'Mi paz no depende de que todo esté perfecto.',
  'Soy más fuerte de lo que el ruido me hace creer.',
  'Hoy honro lo que fue, sin que me detenga.',
  'Cada día que practico, mi cerebro aprende.',
  'No estoy roto. Estoy en proceso.',
  'La música siempre estará aquí para mí.',
  'Puedo pedir ayuda y seguir siendo fuerte.',
  'Hoy es un buen día para ser gentil conmigo.',
  'Lo que hago aquí importa, aunque nadie lo vea.',
  'Mi silencio interior se construye un día a la vez.',
];

export function getTodaysAffirmation(): string {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return DAILY_AFFIRMATIONS[dayOfYear % DAILY_AFFIRMATIONS.length];
}
