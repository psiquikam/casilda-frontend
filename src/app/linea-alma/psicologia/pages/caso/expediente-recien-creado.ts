/**
 * Marca en el estado de navegación (`history.state`): se llega al expediente desde el primer
 * contacto, que acaba de crear el caso. El backend aún no expone `/alma/casos/*`, así que el
 * expediente responde 404 aunque el caso exista; con la marca la página lo explica en vez de
 * mostrar el error genérico. Vive aparte para que la novedad no arrastre la página del caso.
 */
export const ESTADO_EXPEDIENTE_RECIEN_CREADO = 'expedienteRecienCreado';
