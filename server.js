const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// ✅ Socket.IO Setup
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

// ✅ Middleware
app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));
app.use(express.json());

// ✅ 👉 THIS IS THE IMPORTANT PART (SHOW IN BROWSER)
app.get("/", (req, res) => {
    res.send(`
        <html>
            <head>
                <title>CodeCollab Server</title>
            </head>
            <body style="font-family: Arial; text-align:center; margin-top:50px;">
                <h1>🚀 Server is Running</h1>
                <p>Socket.IO is active ✅</p>
                <p>👥 Connected Users: ${Object.keys(userSocketMap).length}</p>
                <p>🏠 Active Rooms: ${roomStates.size}</p>
            </body>
        </html>
    `);
});

// ✅ API Config
const RAPIDAPI_KEY = process.env.RAPID_API_KEY;
const RAPIDAPI_HOST = 'language-complexity-layering.p.rapidapi.com';

// ✅ Language IDs
const LANGUAGE_IDS = {
    javascript: 63,
    python: 71,
    java: 62,
    cpp: 54,
    c: 50,
};

// ✅ Actions
const ACTIONS = {
    JOIN: 'join',
    JOINED: 'joined',
    DISCONNECTED: 'disconnected',
    CODE_CHANGE: 'code-change',
    INPUT_CHANGE: 'input-change',
    OUTPUT_CHANGE: 'output-change',
    LANGUAGE_CHANGE: 'language-change',
    EXECUTE_CODE: 'execute-code',
    ANALYZE_CODE: 'analyze-code',
    ANALYSIS_RESULT: 'analysis-result',
};

const userSocketMap = {};
const roomStates = new Map();

// ✅ Utility Functions
const getAllConnectedClients = (roomId) => {
    const room = io.sockets.adapter.rooms.get(roomId);
    if (!room) return [];

    return Array.from(room).map(socketId => ({
        socketId,
        username: userSocketMap[socketId]
    })).filter(client => client.username);
};

const initRoomState = (roomId) => {
    if (!roomStates.has(roomId)) {
        roomStates.set(roomId, {
            code: '',
            language: 'javascript',
            input: '',
            output: ''
        });
    }
    return roomStates.get(roomId);
};

// ✅ Socket Connection
io.on('connection', (socket) => {
    console.log('🔌 New client connected:', socket.id);

    socket.on(ACTIONS.JOIN, ({ roomId, username }) => {
        if (!roomId || !username) return;

        userSocketMap[socket.id] = username;
        socket.join(roomId);

        const roomState = initRoomState(roomId);
        const clients = getAllConnectedClients(roomId);

        io.to(roomId).emit(ACTIONS.JOINED, {
            clients,
            username,
            socketId: socket.id,
        });

        socket.emit(ACTIONS.CODE_CHANGE, { code: roomState.code });
        socket.emit(ACTIONS.LANGUAGE_CHANGE, { language: roomState.language });
        socket.emit(ACTIONS.INPUT_CHANGE, { input: roomState.input });
    });

    socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code }) => {
        const roomState = initRoomState(roomId);
        roomState.code = code;
        socket.to(roomId).emit(ACTIONS.CODE_CHANGE, { code });
    });

    socket.on(ACTIONS.INPUT_CHANGE, ({ roomId, input }) => {
        const roomState = initRoomState(roomId);
        roomState.input = input;
        socket.to(roomId).emit(ACTIONS.INPUT_CHANGE, { input });
    });

    socket.on(ACTIONS.LANGUAGE_CHANGE, ({ roomId, language }) => {
        const roomState = initRoomState(roomId);
        roomState.language = language;
        socket.to(roomId).emit(ACTIONS.LANGUAGE_CHANGE, { language });
    });

    socket.on('disconnect', () => {
        delete userSocketMap[socket.id];
        console.log('🔌 Client disconnected:', socket.id);
    });
});

//  Health Route (API)
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        users: Object.keys(userSocketMap).length,
        rooms: roomStates.size
    });
});

//  Server Start
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
