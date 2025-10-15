// import React, { useState, useRef, useEffect, useCallback } from 'react';
// import toast from 'react-hot-toast';
// import ACTIONS from '../Actions';
// import Client from '../components/Client';
// import Editor from '../components/Editor';
// import { initSocket } from '../socket';
// import { useLocation, useNavigate, Navigate, useParams } from 'react-router-dom';

// const EditorPage = () => {
//     const socketRef = useRef(null);
//     const editorRef = useRef(null);
//     const location = useLocation();
//     const { roomId } = useParams();
//     const reactNavigator = useNavigate();
    
//     const [clients, setClients] = useState([]);
//     const [language, setLanguage] = useState('javascript');
//     const [input, setInput] = useState('');
//     const [output, setOutput] = useState('');
//     const [isExecuting, setIsExecuting] = useState(false);
//     const [isAnalyzing, setIsAnalyzing] = useState(false);
//     const [analysisResult, setAnalysisResult] = useState(null);

//     // Handle input changes
//     const handleInputChange = useCallback((e) => {
//         const newInput = e.target.value;
//         setInput(newInput);
//         if (socketRef.current) {
//             socketRef.current.emit(ACTIONS.INPUT_CHANGE, { roomId, input: newInput });
//         }
//     }, [roomId]);

//     // Handle language changes
//     const handleLanguageChange = useCallback((e) => {
//         const newLang = e.target.value;
//         setLanguage(newLang);
//         if (socketRef.current) {
//             socketRef.current.emit(ACTIONS.LANGUAGE_CHANGE, { roomId, language: newLang });
//         }
//     }, [roomId]);

//     // Initialize socket connection and event handlers
//     useEffect(() => {
//         if (!location.state?.username) {
//             toast.error('Username required. Redirecting...');
//             reactNavigator('/');
//             return;
//         }

//         const initSocketConnection = async () => {
//             try {
//                 socketRef.current = await initSocket();

//                 // Socket error handlers
//                 socketRef.current.on('connect_error', (error) => {
//                     console.error('Socket connection error:', error);
//                     toast.error('Connection failed. Trying to reconnect...');
//                 });

//                 socketRef.current.on('connect_failed', (error) => {
//                     console.error('Socket connection failed:', error);
//                     toast.error('Connection failed. Please refresh the page.');
//                 });

//                 // Join the room
//                 socketRef.current.emit(ACTIONS.JOIN, {
//                     roomId,
//                     username: location.state.username,
//                 });

//                 // Setup event listeners
//                 setupSocketListeners();
                
//             } catch (error) {
//                 console.error('Failed to initialize socket:', error);
//                 toast.error('Failed to connect. Please try again.');
//             }
//         };

//         const setupSocketListeners = () => {
//             // Handle user joined
//             socketRef.current.on(ACTIONS.JOINED, ({ clients: serverClients, username, socketId }) => {
//                 setClients(serverClients);
//                 if (username && socketId !== socketRef.current.id) {
//                     toast.success(`${username} joined the room.`);
//                 }
//             });

//             // Handle user disconnected
//             socketRef.current.on(ACTIONS.DISCONNECTED, ({ socketId, username }) => {
//                 if (username) {
//                     toast.success(`${username} left the room.`);
//                 }
//                 setClients(prev => prev.filter(client => client.socketId !== socketId));
//             });

//             // Handle code changes from other users
//             socketRef.current.on(ACTIONS.CODE_CHANGE, ({ code }) => {
//                 if (code !== null && editorRef.current) {
//                     editorRef.current.setValue(code);
//                 }
//             });

//             // Handle language changes from other users
//             socketRef.current.on(ACTIONS.LANGUAGE_CHANGE, ({ language: newLang }) => {
//                 if (newLang && newLang !== language) {
//                     setLanguage(newLang);
//                 }
//             });

//             // Handle input changes from other users
//             socketRef.current.on(ACTIONS.INPUT_CHANGE, ({ input: newInput }) => {
//                 if (newInput !== undefined && newInput !== input) {
//                     setInput(newInput);
//                 }
//             });

//             // Handle output changes
//             socketRef.current.on(ACTIONS.OUTPUT_CHANGE, ({ output: newOutput }) => {
//                 setOutput(newOutput);
//                 setIsExecuting(false);
//                 toast.dismiss('exec');
//             });

//             // Handle analysis results
//             socketRef.current.on(ACTIONS.ANALYSIS_RESULT, (result) => {
//                 setIsAnalyzing(false);
//                 setAnalysisResult(result);
                
//                 if (result.analyzing) {
//                     toast.loading(result.message, { id: 'analysis' });
//                 } else if (result.success) {
//                     toast.success('Code analysis completed!', { id: 'analysis' });
//                 } else {
//                     toast.error(result.message || 'Analysis failed', { id: 'analysis' });
//                 }
//             });
//         };

//         initSocketConnection();

//         // Cleanup function
//         return () => {
//             if (socketRef.current) {
//                 socketRef.current.disconnect();
//                 socketRef.current.removeAllListeners();
//             }
//         };
//     }, [roomId, location.state?.username, reactNavigator]);

//     // Room actions
//     const copyRoomId = async () => {
//         try {
//             await navigator.clipboard.writeText(roomId);
//             toast.success('Room ID copied to clipboard!');
//         } catch (err) {
//             toast.error('Failed to copy Room ID');
//             console.error('Copy error:', err);
//         }
//     };

//     const leaveRoom = () => {
//         reactNavigator('/');
//     };

//     // Code execution
//     const executeCode = () => {
//         const code = editorRef.current?.getValue() || '';
        
//         if (!code.trim() || code.includes('// Write your code here') || code.includes('# Write your code here')) {
//             toast.error('Please write some code first!');
//             return;
//         }
        
//         if (!socketRef.current) {
//             toast.error('No connection. Please check your internet connection.');
//             return;
//         }

//         setIsExecuting(true);
//         socketRef.current.emit(ACTIONS.EXECUTE_CODE, { 
//             roomId, 
//             code, 
//             language, 
//             input 
//         });
        
//         toast.loading('Executing your code...', { id: 'exec' });
//     };

//     // Code analysis
//     const analyzeCode = () => {
//         const code = editorRef.current?.getValue() || '';
        
//         if (!code.trim() || code.includes('// Write your code here') || code.includes('# Write your code here')) {
//             toast.error('Please write some code to analyze!');
//             return;
//         }
        
//         if (!socketRef.current) {
//             toast.error('No connection. Please check your internet connection.');
//             return;
//         }

//         setIsAnalyzing(true);
//         setAnalysisResult(null);
//         socketRef.current.emit(ACTIONS.ANALYZE_CODE, { 
//             roomId, 
//             code, 
//             language 
//         });
//     };

//     // Clear functions
//     const clearCode = () => {
//         if (editorRef.current) {
//             editorRef.current.clear();
//         }
//         setAnalysisResult(null);
//         toast.success('Code editor cleared');
//     };

//     const clearInput = () => {
//         setInput('');
//         if (socketRef.current) {
//             socketRef.current.emit(ACTIONS.INPUT_CHANGE, { roomId, input: '' });
//         }
//         toast.success('Input cleared');
//     };

//     const clearOutput = () => {
//         setOutput('');
//         toast.success('Output cleared');
//     };

//     const clearAnalysis = () => {
//         setAnalysisResult(null);
//         toast.success('Analysis cleared');
//     };

//     // Redirect if no location state
//     if (!location.state) {
//         return <Navigate to="/" />;
//     }

//     return (
//         <div className="mainWrap">
//             {/* Sidebar */}
//             <div className="aside">
//                 <div className="asideInner">
//                     <div className="logo">
//                         <img className="logoImage" src="/code-sync.png" alt="CodeCollab Logo" />
//                         <h3>CodeCollab</h3>
//                     </div>
                    
//                     <div className="connectedSection">
//                         <h3>Connected Users ({clients.length})</h3>
//                         <div className="clientsList">
//                             {clients.map((client) => (
//                                 <Client key={client.socketId} username={client.username} />
//                             ))}
//                         </div>
//                     </div>

//                     {/* Analysis Results */}
//                     {analysisResult && !analysisResult.analyzing && (
//                         <div className="analysisSection">
//                             <h3>📊 Code Analysis</h3>
//                             <div className={`analysisResult ${analysisResult.success ? 'success' : 'error'}`}>
//                                 <div className="analysisHeader">
//                                     <span className="analysisStatus">
//                                         {analysisResult.success ? '✅' : '❌'} 
//                                         {analysisResult.message}
//                                     </span>
//                                     <button 
//                                         className="btn clearBtn small" 
//                                         onClick={clearAnalysis}
//                                         title="Clear analysis"
//                                     >
//                                         Clear
//                                     </button>
//                                 </div>
//                                 {analysisResult.data && (
//                                     <div className="analysisData">
//                                         <pre>{JSON.stringify(analysisResult.data, null, 2)}</pre>
//                                     </div>
//                                 )}
//                                 {analysisResult.timestamp && (
//                                     <div className="analysisTimestamp">
//                                         Analyzed at: {analysisResult.timestamp}
//                                     </div>
//                                 )}
//                             </div>
//                         </div>
//                     )}
//                 </div>
                
//                 <div className="sidebarActions">
//                     <button className="btn copyBtn" onClick={copyRoomId}>
//                         📋 Copy Room ID
//                     </button>
//                     <button className="btn leaveBtn" onClick={leaveRoom}>
//                         🚪 Leave Room
//                     </button>
//                 </div>
//             </div>

//             {/* Main Editor Area */}
//             <div className="editorWrap">
//                 {/* Header */}
//                 <div className="editorHeader">
//                     <div className="languageSection">
//                         <label htmlFor="language-select">Programming Language:</label>
//                         <select 
//                             id="language-select"
//                             value={language} 
//                             onChange={handleLanguageChange} 
//                             className="languageSelect"
//                             aria-label="Select programming language"
//                         >
//                             <option value="javascript">JavaScript (Node.js)</option>
//                             <option value="python">Python 3</option>
//                             <option value="java">Java</option>
//                             <option value="cpp">C++</option>
//                             <option value="c">C</option>
//                         </select>
//                     </div>
                    
//                     <div className="editorActions">
//                         <button 
//                             className={`btn runBtn ${isExecuting ? 'loading' : ''}`} 
//                             onClick={executeCode}
//                             disabled={isExecuting}
//                             aria-label="Run code"
//                         >
//                             {isExecuting ? '⚡ Running...' : '🚀 Run Code'}
//                         </button>
//                         <button 
//                             className={`btn analyzeBtn ${isAnalyzing ? 'loading' : ''}`}
//                             onClick={analyzeCode}
//                             disabled={isAnalyzing}
//                             aria-label="Analyze code complexity"
//                         >
//                             {isAnalyzing ? '🔍 Analyzing...' : '📊 Analyze Code'}
//                         </button>
//                         <button 
//                             className="btn clearCodeBtn" 
//                             onClick={clearCode}
//                             aria-label="Clear code editor"
//                         >
//                             🗑️ Clear Code
//                         </button>
//                     </div>
//                 </div>

//                 {/* Code Editor */}
//                 <div className="codeEditorSection">
//                     <Editor
//                         ref={editorRef}
//                         socketRef={socketRef}
//                         roomId={roomId}
//                         language={language}
//                     />
//                 </div>

//                 {/* Input/Output Section */}
//                 <div className="inputOutputSection">
//                     <div className="inputSection">
//                         <div className="sectionHeader">
//                             <label htmlFor="input-area">📥 Input (stdin)</label>
//                             <button 
//                                 className="btn clearBtn small" 
//                                 onClick={clearInput}
//                                 aria-label="Clear input"
//                             >
//                                 Clear
//                             </button>
//                         </div>
//                         <textarea
//                             id="input-area"
//                             className="inputBox"
//                             placeholder="Enter input for your program (if any)..."
//                             value={input}
//                             onChange={handleInputChange}
//                             rows={4}
//                             aria-label="Program input"
//                         />
//                     </div>

//                     <div className="outputSection">
//                         <div className="sectionHeader">
//                             <label>📤 Output</label>
//                             <button 
//                                 className="btn clearBtn small" 
//                                 onClick={clearOutput}
//                                 aria-label="Clear output"
//                             >
//                                 Clear
//                             </button>
//                         </div>
//                         <div className="outputBox">
//                             {output ? (
//                                 <pre className={
//                                     output.toLowerCase().includes('error') || 
//                                     output.toLowerCase().includes('failed') ? 'error' : 'success'
//                                 }>
//                                     {output}
//                                 </pre>
//                             ) : (
//                                 <div className="outputPlaceholder">
//                                     Your program output will appear here...
//                                 </div>
//                             )}
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default EditorPage;



import React, { useState, useRef, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import ACTIONS from '../Actions';
import Client from '../components/Client';
import Editor from '../components/Editor';
import { initSocket } from '../socket';
import { useLocation, useNavigate, Navigate, useParams } from 'react-router-dom';

const EditorPage = () => {
    const socketRef = useRef(null);
    const editorRef = useRef(null);
    const location = useLocation();
    const { roomId } = useParams();
    const reactNavigator = useNavigate();
    
    const [clients, setClients] = useState([]);
    const [language, setLanguage] = useState('javascript');
    const [input, setInput] = useState('');
    const [output, setOutput] = useState('');
    const [isExecuting, setIsExecuting] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);

    // Handle input changes
    const handleInputChange = useCallback((e) => {
        const newInput = e.target.value;
        setInput(newInput);
        if (socketRef.current) {
            socketRef.current.emit(ACTIONS.INPUT_CHANGE, { roomId, input: newInput });
        }
    }, [roomId]);

    // Handle language changes
    const handleLanguageChange = useCallback((e) => {
        const newLang = e.target.value;
        setLanguage(newLang);
        if (socketRef.current) {
            socketRef.current.emit(ACTIONS.LANGUAGE_CHANGE, { roomId, language: newLang });
        }
    }, [roomId]);

    useEffect(() => {
        if (!location.state?.username) {
            toast.error('Username required. Redirecting...');
            reactNavigator('/');
            return;
        }

        const initSocketConnection = async () => {
            try {
                socketRef.current = await initSocket();

                // Socket error handlers
                socketRef.current.on('connect_error', (error) => {
                    console.error('Socket connection error:', error);
                    toast.error('Connection failed. Trying to reconnect...');
                });

                socketRef.current.on('connect_failed', (error) => {
                    console.error('Socket connection failed:', error);
                    toast.error('Connection failed. Please refresh the page.');
                });

                // Join the room
                socketRef.current.emit(ACTIONS.JOIN, {
                    roomId,
                    username: location.state.username,
                });

                // Setup event listeners
                setupSocketListeners();
                
            } catch (error) {
                console.error('Failed to initialize socket:', error);
                toast.error('Failed to connect. Please try again.');
            }
        };

        const setupSocketListeners = () => {
            // Handle user joined - FIXED: Only update clients list
            socketRef.current.on(ACTIONS.JOINED, ({ clients: serverClients, username, socketId }) => {
                console.log('User joined:', username, 'Clients:', serverClients);
                
                // Filter out any duplicate or invalid clients
                const uniqueClients = serverClients.filter((client, index, self) => 
                    index === self.findIndex(c => c.socketId === client.socketId)
                );
                
                setClients(uniqueClients);
                
                if (username && socketId !== socketRef.current.id) {
                    toast.success(`${username} joined the room.`);
                }
            });

            // Handle user disconnected - FIXED: Proper cleanup
            socketRef.current.on(ACTIONS.DISCONNECTED, ({ socketId, username }) => {
                console.log('User disconnected:', username, socketId);
                
                setClients(prev => {
                    const updatedClients = prev.filter(client => client.socketId !== socketId);
                    console.log('Updated clients after disconnect:', updatedClients);
                    return updatedClients;
                });
                
                if (username) {
                    toast.success(`${username} left the room.`);
                }
            });

            // Handle code changes from other users
            socketRef.current.on(ACTIONS.CODE_CHANGE, ({ code }) => {
                if (code !== null && editorRef.current && code !== editorRef.current.getValue()) {
                    editorRef.current.setValue(code);
                }
            });

            // Handle language changes from other users
            socketRef.current.on(ACTIONS.LANGUAGE_CHANGE, ({ language: newLang }) => {
                if (newLang && newLang !== language) {
                    setLanguage(newLang);
                }
            });

            // Handle input changes from other users
            socketRef.current.on(ACTIONS.INPUT_CHANGE, ({ input: newInput }) => {
                if (newInput !== undefined && newInput !== input) {
                    setInput(newInput);
                }
            });

            // Handle output changes
            socketRef.current.on(ACTIONS.OUTPUT_CHANGE, ({ output: newOutput }) => {
                setOutput(newOutput);
                setIsExecuting(false);
                toast.dismiss('exec');
            });

            // Handle analysis results
            socketRef.current.on(ACTIONS.ANALYSIS_RESULT, (result) => {
                setIsAnalyzing(false);
                setAnalysisResult(result);
                
                if (result.analyzing) {
                    toast.loading(result.message, { id: 'analysis' });
                } else if (result.success) {
                    toast.success('Code analysis completed!', { id: 'analysis' });
                } else {
                    toast.error(result.message || 'Analysis failed', { id: 'analysis' });
                }
            });
        };

        initSocketConnection();

        // Cleanup function
        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current.removeAllListeners();
            }
        };
    }, [roomId, location.state?.username, reactNavigator]);

    // Room actions
    const copyRoomId = async () => {
        try {
            await navigator.clipboard.writeText(roomId);
            toast.success('Room ID copied to clipboard!');
        } catch (err) {
            toast.error('Failed to copy Room ID');
        }
    };

    const leaveRoom = () => {
        reactNavigator('/');
    };

    // Code execution
    const executeCode = () => {
        const code = editorRef.current?.getValue() || '';
        
        if (!code.trim()) {
            toast.error('Please write some code first!');
            return;
        }
        
        if (!socketRef.current) {
            toast.error('No connection. Please check your internet connection.');
            return;
        }

        setIsExecuting(true);
        socketRef.current.emit(ACTIONS.EXECUTE_CODE, { 
            roomId, 
            code, 
            language, 
            input 
        });
        
        toast.loading('Executing your code...', { id: 'exec' });
    };

    // Code analysis
    const analyzeCode = () => {
        const code = editorRef.current?.getValue() || '';
        
        if (!code.trim()) {
            toast.error('Please write some code to analyze!');
            return;
        }
        
        if (!socketRef.current) {
            toast.error('No connection. Please check your internet connection.');
            return;
        }

        setIsAnalyzing(true);
        setAnalysisResult(null);
        socketRef.current.emit(ACTIONS.ANALYZE_CODE, { 
            roomId, 
            code, 
            language 
        });
    };

    // Clear functions
    const clearCode = () => {
        if (editorRef.current) {
            editorRef.current.clear();
        }
        setAnalysisResult(null);
        toast.success('Code editor cleared');
    };

    const clearInput = () => {
        setInput('');
        if (socketRef.current) {
            socketRef.current.emit(ACTIONS.INPUT_CHANGE, { roomId, input: '' });
        }
        toast.success('Input cleared');
    };

    const clearOutput = () => {
        setOutput('');
        toast.success('Output cleared');
    };

    const clearAnalysis = () => {
        setAnalysisResult(null);
        toast.success('Analysis cleared');
    };

    // Redirect if no location state
    if (!location.state) {
        return <Navigate to="/" />;
    }

    return (
        <div className="mainWrap">
            {/* Sidebar */}
            <div className="aside">
                <div className="asideInner">
                    <div className="logo">
                        <img className="logoImage" src="/code-sync.png" alt="CodeCollab Logo" />
                        <h3>CodeCollab</h3>
                    </div>
                    
                    <div className="connectedSection">
                        <h3>Connected Users ({clients.length})</h3>
                        <div className="clientsList">
                            {clients.map((client) => (
                                <Client key={client.socketId} username={client.username} />
                            ))}
                        </div>
                    </div>

                    {/* Analysis Results */}
                    {analysisResult && !analysisResult.analyzing && (
                        <div className="analysisSection">
                            <h3>📊 Code Analysis</h3>
                            <div className={`analysisResult ${analysisResult.success ? 'success' : 'error'}`}>
                                <div className="analysisHeader">
                                    <span className="analysisStatus">
                                        {analysisResult.success ? '✅' : '❌'} 
                                        {analysisResult.message}
                                    </span>
                                    <button 
                                        className="btn clearBtn small" 
                                        onClick={clearAnalysis}
                                        title="Clear analysis"
                                    >
                                        Clear
                                    </button>
                                </div>
                                {analysisResult.data && (
                                    <div className="analysisData">
                                        <pre>{JSON.stringify(analysisResult.data, null, 2)}</pre>
                                    </div>
                                )}
                                {analysisResult.timestamp && (
                                    <div className="analysisTimestamp">
                                        Analyzed at: {analysisResult.timestamp}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                
                <div className="sidebarActions">
                    <button className="btn copyBtn" onClick={copyRoomId}>
                        📋 Copy Room ID
                    </button>
                    <button className="btn leaveBtn" onClick={leaveRoom}>
                        🚪 Leave Room
                    </button>
                </div>
            </div>

            {/* Main Editor Area */}
            <div className="editorWrap">
                {/* Header */}
                <div className="editorHeader">
                    <div className="languageSection">
                        <label htmlFor="language-select">Programming Language:</label>
                        <select 
                            id="language-select"
                            value={language} 
                            onChange={handleLanguageChange} 
                            className="languageSelect"
                        >
                            <option value="javascript">JavaScript</option>
                            <option value="python">Python</option>
                            <option value="java">Java</option>
                            <option value="cpp">C++</option>
                            <option value="c">C</option>
                        </select>
                    </div>
                    
                    <div className="editorActions">
                        <button 
                            className={`btn runBtn ${isExecuting ? 'loading' : ''}`} 
                            onClick={executeCode}
                            disabled={isExecuting}
                        >
                            {isExecuting ? '⚡ Running...' : '🚀 Run Code'}
                        </button>
                        <button 
                            className={`btn analyzeBtn ${isAnalyzing ? 'loading' : ''}`}
                            onClick={analyzeCode}
                            disabled={isAnalyzing}
                        >
                            {isAnalyzing ? '🔍 Analyzing...' : '📊 Analyze Code'}
                        </button>
                        <button 
                            className="btn clearCodeBtn" 
                            onClick={clearCode}
                        >
                            🗑️ Clear Code
                        </button>
                    </div>
                </div>

                {/* Code Editor */}
                <div className="codeEditorSection">
                    <Editor
                        ref={editorRef}
                        socketRef={socketRef}
                        roomId={roomId}
                        language={language}
                    />
                </div>

                {/* Input/Output Section */}
                <div className="inputOutputSection">
                    <div className="inputSection">
                        <div className="sectionHeader">
                            <label htmlFor="input-area">📥 Input</label>
                            <button 
                                className="btn clearBtn small" 
                                onClick={clearInput}
                            >
                                Clear
                            </button>
                        </div>
                        <textarea
                            id="input-area"
                            className="inputBox"
                            placeholder="Enter input for your program..."
                            value={input}
                            onChange={handleInputChange}
                            rows={4}
                        />
                    </div>

                    <div className="outputSection">
                        <div className="sectionHeader">
                            <label>📤 Output</label>
                            <button 
                                className="btn clearBtn small" 
                                onClick={clearOutput}
                            >
                                Clear
                            </button>
                        </div>
                        <div className="outputBox">
                            {output ? (
                                <pre className={
                                    output.toLowerCase().includes('error') ? 'error' : 'success'
                                }>
                                    {output}
                                </pre>
                            ) : (
                                <div className="outputPlaceholder">
                                    Your program output will appear here...
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditorPage;