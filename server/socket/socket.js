let io;

export function setupSocket(server, Server) {
	io = new Server(server, { cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' } });
	io.on('connection', socket => socket.on('join', userId => socket.join(String(userId))));
	return io;
}

export function notifyUser(userId, payload) {
	io?.to(String(userId)).emit('notification', payload);
}
