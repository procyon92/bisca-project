// Ficheiro: src/utils/timer.js

/**
 * Utilitários para gestão de temporizadores de jogo.
 * G3: Implementação do limite de 20 segundos (NF5).
 */

/**
 * Inicia ou reinicia o temporizador de turno.
 * @param {Object} game - Estado do jogo.
 * @param {Function} callback - Função a executar quando o tempo acaba (handleGameTimeout).
 * @param {Number} duration - Duração em milissegundos (Padrão: 20000ms = 20s).
 */
export const setGameTimeout = (game, callback, duration = 20000) => {
    if (!game) return;

    // 1. Limpeza de segurança: Se já existir um timer a correr, cancela-o.
    if (game.timer) {
        clearTimeout(game.timer);
    }

    // 2. Configuração da propriedade 'timer' no objeto game.
    // enumerable: false é CRÍTICO para o Socket.IO não tentar enviar o objeto Timer para o cliente.
    if (!Object.getOwnPropertyDescriptor(game, 'timer')) {
        Object.defineProperty(game, "timer", {
            writable: true,
            enumerable: false, // Oculto da serialização JSON
            configurable: true,
            value: null
        });
    }

    // 3. Define o prazo absoluto para a UI (Frontend).
    game.turnDeadline = Date.now() + duration;

    // DEBUG: Ajuda a visualizar no terminal o fluxo do jogo
    // console.log(`⏱️ [TIMER START] Jogo ${game.id} | Jogador: ${game.turnPlayerId} | ${duration}ms`);

    // 4. Inicia o novo temporizador
    game.timer = setTimeout(() => {
        try {
            // Normalização do status para evitar erros de Case Sensitivity
            const currentStatus = game.status ? game.status.toUpperCase() : "";

            // console.log(`⏰ [TIMER END] Jogo ${game.id}. Status atual: ${currentStatus}`);

            // Apenas executa a penalização se o jogo ainda estiver ativo
            // Aceitamos 'PLAYING' ou 'PL' (caso tenhas abreviado na BD)
            if (currentStatus === "PLAYING" || currentStatus === "PL") {
                console.log(`⚡ [TIMER ACTION] Timeout no jogo ${game.id}. A aplicar penalização...`);

                // Limpa o deadline visualmente e a referência do timer
                game.turnDeadline = null;
                game.timer = null;

                // Executa a lógica de timeout (handleGameTimeout do engine.js)
                if (typeof callback === 'function') {
                    callback(game);
                } else {
                    console.error(`❌ [TIMER ERROR] Callback inválido no jogo ${game.id}.`);
                }
            }
        } catch (error) {
            console.error(`❌ [TIMER CRASH] Erro crítico ao processar timeout do jogo ${game.id}:`, error);
        }
    }, duration);
};

/**
 * Cancela o temporizador de forma limpa.
 * Deve ser chamado sempre que uma jogada é feita ou o jogo termina.
 * @param {Object} game - Estado do jogo.
 */
export const clearGameTimeout = (game) => {
    if (game) {
        if (game.timer) {
            // console.log(`🛑 [TIMER CLEAR] Cancelado para o jogo ${game.id}`);
            clearTimeout(game.timer);
            game.timer = null;
        }
        // Remove o deadline para que o frontend saiba que o cronómetro parou
        game.turnDeadline = null;
    }
};