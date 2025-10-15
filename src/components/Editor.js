
// import React, { useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
// import Codemirror from 'codemirror';
// import 'codemirror/lib/codemirror.css';
// import 'codemirror/theme/material-darker.css';
// import 'codemirror/mode/javascript/javascript';
// import 'codemirror/mode/python/python';
// import 'codemirror/mode/clike/clike';
// import 'codemirror/addon/edit/closetag';
// import 'codemirror/addon/edit/closebrackets';
// import 'codemirror/addon/selection/active-line';
// import ACTIONS from '../Actions';

// const Editor = forwardRef(({ socketRef, roomId, language, onCodeChange }, ref) => {
//     const editorRef = useRef(null);
//     const codeMirrorRef = useRef(null);
//     const isRemoteChange = useRef(false);

//     // Expose functions to parent
//     useImperativeHandle(ref, () => ({
//         getValue: () => codeMirrorRef.current?.getValue(),
//         setValue: (code) => {
//             if (codeMirrorRef.current && code !== null && code !== undefined) {
//                 isRemoteChange.current = true;
//                 codeMirrorRef.current.setValue(code);
//                 setTimeout(() => {
//                     isRemoteChange.current = false;
//                 }, 100);
//             }
//         },
//         clear: () => {
//             if (codeMirrorRef.current) {
//                 isRemoteChange.current = true;
//                 codeMirrorRef.current.setValue('');
//                 setTimeout(() => {
//                     isRemoteChange.current = false;
//                 }, 100);
//             }
//         }
//     }));

//     useEffect(() => {
//         // Initialize CodeMirror
//         const editor = Codemirror.fromTextArea(
//             document.getElementById('realtimeEditor'),
//             {
//                 mode: getModeForLanguage(language),
//                 theme: 'material-darker',
//                 autoCloseTags: true,
//                 autoCloseBrackets: true,
//                 lineNumbers: true,
//                 indentUnit: 4,
//                 tabSize: 4,
//                 lineWrapping: true,
//                 matchBrackets: true,
//                 styleActiveLine: true,
//                 extraKeys: {
//                     'Tab': function(cm) {
//                         if (cm.somethingSelected()) {
//                             cm.indentSelection('add');
//                         } else {
//                             cm.replaceSelection('    ', 'end');
//                         }
//                     },
//                     'Shift-Tab': 'indentLess'
//                 }
//             }
//         );

//         codeMirrorRef.current = editor;

//         // Set initial value only if editor is empty
//         if (!editor.getValue().trim()) {
//             editor.setValue(getDefaultCode(language));
//         }

//         const handleChange = (instance, changes) => {
//             const { origin } = changes;
//             const code = instance.getValue();
            
//             // Call parent callback if provided
//             if (onCodeChange) {
//                 onCodeChange(code);
//             }

//             // Emit changes to other users (only if not from remote and socket is connected)
//             if (origin !== 'setValue' && !isRemoteChange.current && socketRef?.current) {
//                 socketRef.current.emit(ACTIONS.CODE_CHANGE, { 
//                     roomId, 
//                     code
//                 });
//             }
//         };

//         editor.on('change', handleChange);

//         // Handle incoming code changes from other users
//         if (socketRef?.current) {
//             const handleIncomingCode = ({ code }) => {
//                 if (code !== null && codeMirrorRef.current && code !== codeMirrorRef.current.getValue()) {
//                     isRemoteChange.current = true;
//                     codeMirrorRef.current.setValue(code);
//                     setTimeout(() => {
//                         isRemoteChange.current = false;
//                     }, 100);
//                 }
//             };
            
//             socketRef.current.on(ACTIONS.CODE_CHANGE, handleIncomingCode);

//             return () => {
//                 editor.off('change', handleChange);
//                 if (socketRef.current) {
//                     // eslint-disable-next-line react-hooks/exhaustive-deps
//                     socketRef.current.off(ACTIONS.CODE_CHANGE, handleIncomingCode);
//                 }
//             };
//         }

//         return () => {
//             editor.off('change', handleChange);
//             if (editor.toTextArea) {
//                 editor.toTextArea();
//             }
//         };
//     // eslint-disable-next-line no-use-before-define
//     }, [roomId, socketRef, onCodeChange, language, getDefaultCode]);

//     useEffect(() => {
//         if (codeMirrorRef.current) {
//             const currentCode = codeMirrorRef.current.getValue();
//             const isDefaultCode = Object.values(getDefaultCodes()).includes(currentCode.trim());
            
//             if (isDefaultCode) {
//                 codeMirrorRef.current.setValue(getDefaultCode(language));
//             }
//             codeMirrorRef.current.setOption('mode', getModeForLanguage(language));
//         }
//     }, [language]);

//     const getModeForLanguage = (lang) => {
//         const modes = {
//             javascript: 'javascript',
//             python: 'python',
//             java: 'text/x-java',
//             cpp: 'text/x-c++src',
//             c: 'text/x-csrc',
//         };
//         return modes[lang] || 'javascript';
//     };

//     const getDefaultCodes = () => ({
//         javascript: `// Welcome to CodeCollab! Write your JavaScript code here
// function greet(name) {
//     return "Hello, " + name + "!";
// }

// // Example usage
// console.log(greet("World"));`,
//         python: `# Welcome to CodeCollab! Write your Python code here
// def greet(name):
//     return f"Hello, {name}!"

// # Example usage
// print(greet("World"))`,
//         java: `// Welcome to CodeCollab! Write your Java code here
// public class Main {
//     public static String greet(String name) {
//         return "Hello, " + name + "!";
//     }
    
//     public static void main(String[] args) {
//         System.out.println(greet("World"));
//     }
// }`,
//         cpp: `// Welcome to CodeCollab! Write your C++ code here
// #include <iostream>
// #include <string>

// std::string greet(std::string name) {
//     return "Hello, " + name + "!";
// }

// int main() {
//     std::cout << greet("World") << std::endl;
//     return 0;
// }`,
//         c: `// Welcome to CodeCollab! Write your C code here
// #include <stdio.h>
// #include <string.h>

// void greet(char* name) {
//     printf("Hello, %s!\\n", name);
// }

// int main() {
//     greet("World");
//     return 0;
// }`
//     });

//     const getDefaultCode = (lang) => {
//         return getDefaultCodes()[lang] || getDefaultCodes()['javascript'];
//     };

//     return (
//         <div className="editor-container">
//             <textarea id="realtimeEditor"></textarea>
//         </div>
//     );
// });

// Editor.displayName = 'Editor';
// export default Editor;






















import React, { useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
import Codemirror from 'codemirror';
import 'codemirror/lib/codemirror.css';
import 'codemirror/theme/dracula.css';
import 'codemirror/mode/javascript/javascript';
import 'codemirror/mode/python/python';
import 'codemirror/mode/clike/clike';
import 'codemirror/addon/edit/closetag';
import 'codemirror/addon/edit/closebrackets';
import ACTIONS from '../Actions';

const Editor = forwardRef(({ socketRef, roomId, language, onCodeChange }, ref) => {
    const editorRef = useRef(null);
    const codeMirrorRef = useRef(null);
    const isRemoteChange = useRef(false);
    const lastCursorPosition = useRef({ line: 0, ch: 0 });

    // Expose functions to parent
    useImperativeHandle(ref, () => ({
        getValue: () => codeMirrorRef.current?.getValue(),
        setValue: (code) => {
            if (codeMirrorRef.current && code !== null && code !== undefined) {
                isRemoteChange.current = true;
                
                // Save current cursor position
                const cursor = codeMirrorRef.current.getCursor();
                lastCursorPosition.current = cursor;
                
                codeMirrorRef.current.setValue(code);
                
                // Restore cursor position after setting value
                setTimeout(() => {
                    if (codeMirrorRef.current) {
                        codeMirrorRef.current.setCursor(cursor);
                        codeMirrorRef.current.focus();
                    }
                    isRemoteChange.current = false;
                }, 10);
            }
        },
        clear: () => {
            if (codeMirrorRef.current) {
                isRemoteChange.current = true;
                codeMirrorRef.current.setValue('');
                setTimeout(() => {
                    isRemoteChange.current = false;
                }, 100);
            }
        },
        focus: () => {
            if (codeMirrorRef.current) {
                codeMirrorRef.current.focus();
            }
        }
    }));

    useEffect(() => {
        // Initialize CodeMirror
        const editor = Codemirror.fromTextArea(
            document.getElementById('realtimeEditor'),
            {
                mode: getModeForLanguage(language),
                theme: 'dracula',
                autoCloseTags: true,
                autoCloseBrackets: true,
                lineNumbers: true,
                indentUnit: 4,
                tabSize: 4,
                lineWrapping: true,
                matchBrackets: true,
                showCursorWhenSelecting: true,
                cursorBlinkRate: 530,
                styleActiveLine: false, // Disabled to prevent cursor issues
                electricChars: false, // Disabled to prevent automatic cursor movement
                extraKeys: {
                    'Tab': function(cm) {
                        if (cm.somethingSelected()) {
                            cm.indentSelection('add');
                        } else {
                            cm.replaceSelection('    ', 'end');
                        }
                    },
                    'Shift-Tab': 'indentLess'
                },
                gutters: ['CodeMirror-linenumbers'],
                // Important cursor settings
                cursorHeight: 1,
                resetSelectionOnContextMenu: false,
                workDelay: 100,
                workTime: 100
            }
        );

        codeMirrorRef.current = editor;
        editorRef.current = editor;

        // Set initial value
        editor.setValue(getDefaultCode(language));

        // Focus the editor after initialization
        setTimeout(() => {
            editor.focus();
            editor.refresh();
        }, 200);

        const handleChange = (instance, changes) => {
            const { origin } = changes;
            const code = instance.getValue();
            
            // Update last cursor position
            lastCursorPosition.current = instance.getCursor();
            
            if (onCodeChange) {
                onCodeChange(code);
            }

            // Emit changes to other users (only if not from remote)
            if (origin !== 'setValue' && !isRemoteChange.current && socketRef?.current) {
                socketRef.current.emit(ACTIONS.CODE_CHANGE, { 
                    roomId, 
                    code
                });
            }
        };

        // Handle cursor activity - prevent automatic movement
        const handleCursorActivity = (instance) => {
            // Prevent cursor from jumping back
            const cursor = instance.getCursor();
            lastCursorPosition.current = cursor;
        };

        // Handle before change to prevent cursor issues
        const handleBeforeChange = (instance, change) => {
            // This helps prevent cursor jumping
            if (change.origin === '+input' || change.origin === '+delete') {
                // Normal user input, allow it
            }
        };

        editor.on('change', handleChange);
        editor.on('cursorActivity', handleCursorActivity);
        editor.on('beforeChange', handleBeforeChange);

        // Handle incoming code changes from other users
        if (socketRef?.current) {
            const handleIncomingCode = ({ code }) => {
                if (code !== null && codeMirrorRef.current && code !== codeMirrorRef.current.getValue()) {
                    // Save current cursor and selection
                    const currentCursor = codeMirrorRef.current.getCursor();
                    const scrollInfo = codeMirrorRef.current.getScrollInfo();
                    
                    isRemoteChange.current = true;
                    
                    // Set the new code
                    codeMirrorRef.current.setValue(code);
                    
                    // Restore cursor position and scroll after a delay
                    setTimeout(() => {
                        if (codeMirrorRef.current) {
                            codeMirrorRef.current.setCursor(currentCursor);
                            codeMirrorRef.current.scrollTo(scrollInfo.left, scrollInfo.top);
                            codeMirrorRef.current.focus();
                        }
                        isRemoteChange.current = false;
                    }, 50);
                }
            };
            
            socketRef.current.on(ACTIONS.CODE_CHANGE, handleIncomingCode);

            return () => {
                editor.off('change', handleChange);
                editor.off('cursorActivity', handleCursorActivity);
                editor.off('beforeChange', handleBeforeChange);
                if (socketRef.current) {
                    socketRef.current.off(ACTIONS.CODE_CHANGE, handleIncomingCode);
                }
            };
        }

        return () => {
            editor.off('change', handleChange);
            editor.off('cursorActivity', handleCursorActivity);
            editor.off('beforeChange', handleBeforeChange);
            if (editor.toTextArea) {
                editor.toTextArea();
            }
        };
    }, [roomId, socketRef, onCodeChange]);

    useEffect(() => {
        if (codeMirrorRef.current) {
            // Save current content and cursor
            const currentContent = codeMirrorRef.current.getValue();
            const cursor = codeMirrorRef.current.getCursor();
            
            codeMirrorRef.current.setOption('mode', getModeForLanguage(language));
            
            // Restore cursor after mode change
            setTimeout(() => {
                if (codeMirrorRef.current) {
                    codeMirrorRef.current.setCursor(cursor);
                    codeMirrorRef.current.focus();
                }
            }, 50);
        }
    }, [language]);

    const getModeForLanguage = (lang) => {
        const modes = {
            javascript: 'javascript',
            python: 'python',
            java: 'text/x-java',
            cpp: 'text/x-c++src',
            c: 'text/x-csrc',
        };
        return modes[lang] || 'javascript';
    };

    const getDefaultCode = (lang) => {
        const defaultCodes = {
            javascript: `// Welcome to CodeCollab!\nconsole.log("Hello World!");`,
            python: `# Welcome to CodeCollab!\nprint("Hello World!")`,
            java: `// Welcome to CodeCollab!\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello World!");\n    }\n}`,
            cpp: `// Welcome to CodeCollab!\n#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello World!" << endl;\n    return 0;\n}`,
            c: `// Welcome to CodeCollab!\n#include <stdio.h>\n\nint main() {\n    printf("Hello World!\\n");\n    return 0;\n}`
        };
        return defaultCodes[lang] || defaultCodes['javascript'];
    };

    return (
        <div className="editor-container">
            <textarea id="realtimeEditor"></textarea>
        </div>
    );
});

Editor.displayName = 'Editor';
export default Editor;