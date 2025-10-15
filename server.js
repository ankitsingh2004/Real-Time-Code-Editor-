const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));
app.use(express.json());

// API Configuration
const RAPIDAPI_KEY = process.env.RAPID_API_KEY;
const RAPIDAPI_HOST = 'language-complexity-layering.p.rapidapi.com';

// Language Configuration
const LANGUAGE_IDS = {
    javascript: 63,
    python: 71,
    java: 62,
    cpp: 54,
    c: 50,
};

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

// Utility functions
const getAllConnectedClients = (roomId) => {
    const room = io.sockets.adapter.rooms.get(roomId);
    if (!room) return [];
    
    return Array.from(room).map(socketId => ({
        socketId,
        username: userSocketMap[socketId]
    })).filter(client => client.username && client.socketId);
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

// Socket.IO Connection Handling
io.on('connection', (socket) => {
    console.log('🔌 New client connected:', socket.id);

    // Join room - FIXED: Prevent duplicate users
    socket.on(ACTIONS.JOIN, ({ roomId, username }) => {
        if (!roomId || !username) {
            socket.emit('error', { message: 'Room ID and username are required' });
            return;
        }

        try {
            // Remove any existing entry for this socket ID to prevent duplicates
            if (userSocketMap[socket.id]) {
                console.log('Removing existing user entry for:', socket.id);
                delete userSocketMap[socket.id];
            }

            userSocketMap[socket.id] = username;
            socket.join(roomId);

            const roomState = initRoomState(roomId);
            const clients = getAllConnectedClients(roomId);

            // Remove duplicates from clients array
            const uniqueClients = Array.from(new Map(clients.map(client => [client.socketId, client])).values());

            console.log(`👤 ${username} joined room: ${roomId}, Clients:`, uniqueClients.length);

            // Notify all clients in the room
            io.to(roomId).emit(ACTIONS.JOINED, {
                clients: uniqueClients,
                username,
                socketId: socket.id,
            });

            // Send current room state to the new user
            socket.emit(ACTIONS.CODE_CHANGE, { code: roomState.code });
            socket.emit(ACTIONS.LANGUAGE_CHANGE, { language: roomState.language });
            socket.emit(ACTIONS.INPUT_CHANGE, { input: roomState.input });

        } catch (error) {
            console.error('Join room error:', error);
            socket.emit('error', { message: 'Failed to join room' });
        }
    });

    // Handle code changes
    socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code }) => {
        if (!roomId || code === undefined) return;
        
        try {
            const roomState = initRoomState(roomId);
            roomState.code = code;
            
            // Broadcast to other users in the room
            socket.to(roomId).emit(ACTIONS.CODE_CHANGE, { code });
        } catch (error) {
            console.error('Code change error:', error);
        }
    });

    // Handle input changes
    socket.on(ACTIONS.INPUT_CHANGE, ({ roomId, input }) => {
        if (!roomId || input === undefined) return;
        
        try {
            const roomState = initRoomState(roomId);
            roomState.input = input;
            socket.to(roomId).emit(ACTIONS.INPUT_CHANGE, { input });
        } catch (error) {
            console.error('Input change error:', error);
        }
    });

    // Handle language changes
    socket.on(ACTIONS.LANGUAGE_CHANGE, ({ roomId, language }) => {
        if (!roomId || !language) return;
        
        try {
            const roomState = initRoomState(roomId);
            roomState.language = language;
            socket.to(roomId).emit(ACTIONS.LANGUAGE_CHANGE, { language });
        } catch (error) {
            console.error('Language change error:', error);
        }
    });

    // Handle code execution
    socket.on(ACTIONS.EXECUTE_CODE, async ({ roomId, code, language, input }) => {
        if (!roomId || !code || !language) {
            io.to(roomId).emit(ACTIONS.OUTPUT_CHANGE, { 
                output: '❌ Error: Missing required fields' 
            });
            return;
        }

        try {
            console.log(`🚀 Executing ${language} code in room: ${roomId}`);
            
            // Use Judge0 for code execution
            const langId = LANGUAGE_IDS[language];
            if (!langId) {
                throw new Error(`Unsupported language: ${language}`);
            }

            const submissionData = {
                source_code: Buffer.from(code).toString('base64'),
                language_id: langId,
                stdin: Buffer.from(input || '').toString('base64'),
                cpu_time_limit: 5,
                memory_limit: 128000
            };

            const submitResponse = await axios.post(
                'https://ce.judge0.com/submissions?base64_encoded=true&wait=false',
                submissionData,
                {
                    headers: { 'content-type': 'application/json' },
                    timeout: 10000
                }
            );

            if (submitResponse.status !== 201) {
                throw new Error(`Submission failed: ${submitResponse.statusText}`);
            }

            const token = submitResponse.data.token;

            // Poll for results
            let result;
            let attempts = 0;
            const maxAttempts = 15;
            
            while (attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 1500));
                attempts++;

                try {
                    const resultResponse = await axios.get(
                        `https://ce.judge0.com/submissions/${token}?base64_encoded=true&fields=*`,
                        { timeout: 10000 }
                    );

                    result = resultResponse.data;
                    const statusId = result.status.id;

                    if (statusId !== 1 && statusId !== 2) {
                        break;
                    }
                } catch (pollError) {
                    if (attempts >= maxAttempts) {
                        throw new Error('Timeout waiting for execution results');
                    }
                }
            }

            // Format output
            let output = '';
            const statusDesc = result.status?.description || 'Unknown';

            const decodeBase64 = (text) => {
                if (!text) return '';
                try {
                    return Buffer.from(text, 'base64').toString();
                } catch {
                    return text;
                }
            };

            const stdout = decodeBase64(result.stdout);
            const stderr = decodeBase64(result.stderr);
            const compileOutput = decodeBase64(result.compile_output);

            if (stdout) {
                output += `✅ Execution Successful\n`;
                output += `Output:\n${stdout}\n`;
            } else if (stderr) {
                output += `❌ Runtime Error (${statusDesc}):\n${stderr}\n`;
            } else if (compileOutput) {
                output += `❌ Compilation Error:\n${compileOutput}\n`;
            } else {
                output += `Status: ${statusDesc}\nNo output produced.\n`;
            }

            if (result.time) output += `\n⏱️ Time: ${result.time}s`;
            if (result.memory) output += ` | 💾 Memory: ${Math.round(result.memory / 1024)}KB`;

            const roomState = initRoomState(roomId);
            roomState.output = output;
            
            io.to(roomId).emit(ACTIONS.OUTPUT_CHANGE, { output });
            
        } catch (error) {
            console.error('Execution handler error:', error);
            io.to(roomId).emit(ACTIONS.OUTPUT_CHANGE, { 
                output: `❌ Execution failed: ${error.message}` 
            });
        }
    });

    // Handle code analysis
    socket.on(ACTIONS.ANALYZE_CODE, async ({ roomId, code, language }) => {
        if (!roomId || !code) {
            socket.emit(ACTIONS.ANALYSIS_RESULT, {
                success: false,
                message: '❌ Missing code for analysis'
            });
            return;
        }

        try {
            // Notify analysis start
            io.to(roomId).emit(ACTIONS.ANALYSIS_RESULT, {
                success: true,
                analyzing: true,
                message: '🔍 Analyzing code complexity...'
            });

            // Use RapidAPI for code analysis
            const formData = new URLSearchParams();
            formData.append('code', code);
            formData.append('language', language);

            const response = await axios.post(
                `https://${RAPIDAPI_HOST}/api/language-complexity-layering`,
                formData.toString(),
                {
                    headers: {
                        'x-rapidapi-key': RAPIDAPI_KEY,
                        'x-rapidapi-host': RAPIDAPI_HOST,
                        'Content-Type': 'application/x-www-form-urlencoded'
                    },
                    timeout: 15000
                }
            );

            io.to(roomId).emit(ACTIONS.ANALYSIS_RESULT, {
                success: true,
                data: response.data,
                message: 'Code analysis completed successfully',
                timestamp: new Date().toLocaleString()
            });

        } catch (error) {
            console.error('Analysis handler error:', error);
            io.to(roomId).emit(ACTIONS.ANALYSIS_RESULT, {
                success: false,
                message: `❌ Analysis failed: ${error.message}`
            });
        }
    });

    // Handle disconnection - FIXED: Proper cleanup
    socket.on('disconnecting', () => {
        const rooms = Array.from(socket.rooms);
        const username = userSocketMap[socket.id];
        
        console.log(`User disconnecting: ${username}, Socket: ${socket.id}`);
        
        rooms.forEach(roomId => {
            if (roomId !== socket.id) {
                socket.to(roomId).emit(ACTIONS.DISCONNECTED, {
                    socketId: socket.id,
                    username,
                });
            }
        });
        
        // Clean up user data
        delete userSocketMap[socket.id];
    });

    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected:', socket.id);
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: '✅ OK', 
        timestamp: new Date().toISOString(),
        connectedUsers: Object.keys(userSocketMap).length,
        activeRooms: roomStates.size
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});