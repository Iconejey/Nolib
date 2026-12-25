let socket_instance = null;

/**
 * Gets or initializes the singleton Socket.io client connection
 * @param {object} [options]
 * @returns {import('socket.io-client').Socket}
 */
export function getSocket(options) {
	if (!socket_instance) socket_instance = window.io?.(options);
	return socket_instance;
}
