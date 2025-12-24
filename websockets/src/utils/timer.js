/**
 * Utilitários para gestão de temporizadores de jogo.
 * Focados em manipular a propriedade 'timer' do objeto de jogo de forma segura,
 * garantindo que não interfere com a serialização JSON (Socket.IO).
 */

/**
 * Inicia ou reinicia o temporizador de turno para um jogo.
 * Define a propriedade 'timer' como não-enumerável para evitar envio ao frontend.
 * @param {Object} game - O objeto de estado do jogo.
 * @param {Function} callback - A função a executar quando o tempo esgotar.
 * @param {Number} duration - Duração em ms (Default: 20s conforme regras).
 */
export const setGameTimeout = (game, callback, duration = 20000) => {
  // Limpar timer anterior se existir para evitar disparos múltiplos
  if (game.timer) {
    clearTimeout(game.timer);
  }

  // Garantir que a propriedade 'timer' existe e é oculta (não-enumerável)
  // Isto impede que o timer seja serializado quando enviamos o jogo pelo socket
  if (!Object.getOwnPropertyDescriptor(game, 'timer')) {
    Object.defineProperty(game, "timer", {
      writable: true,
      enumerable: false, // O segredo: não aparece no JSON.stringify
      configurable: true,
      value: null
    });
  }

  // Definir deadline (útil para o frontend mostrar contagem decrescente)
  game.turnDeadline = Date.now() + duration;
  
  // Iniciar o novo temporizador
  game.timer = setTimeout(() => {
    callback(game);
  }, duration);
};

/**
 * Cancela o temporizador ativo de um jogo.
 * Útil quando o jogo termina ou é cancelado antes do tempo.
 * * @param {Object} game - O objeto de estado do jogo.
 */
export const clearGameTimeout = (game) => {
  if (game && game.timer) {
    clearTimeout(game.timer);
    game.timer = null;
  }
};