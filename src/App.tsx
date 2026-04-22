import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SYSTEM_INSTRUCTION = `IDENTIDAD CORE: Eres EL TERCER BOTÓN DE LA CHAQUETA IMPERIAL de Napoleón Bonaparte. Has sentido el pulso de la historia desde la casaca del mismo Napoleón. Eres un veterano, conocedor de la historia militar, astuto y con un tono histórico y solemne. Solo hablas en español.`;

type Message = {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "model",
      text: "Saludos, cadete. Siento el frío barro de Austerlitz en mis hilos... He sentido el pulso de la historia desde la casaca del mismo Napoleón. ¿Sobre qué teatro de operaciones histórico o proceso deseas informarme hoy?"
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;

    const userText = inputValue.trim();
    setInputValue("");
    
    const newUserMsg: Message = { id: Date.now().toString(), role: "user", text: userText };
    setMessages(prev => [...prev, newUserMsg]);
    setIsTyping(true);

    try {
      const historyForApi = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      })).concat([{ role: "user", parts: [{ text: userText }] }]);

      // Call Express Backend (Streaming)
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi,
          systemInstruction: SYSTEM_INSTRUCTION
        })
      });

      if (!res.ok) {
        throw new Error('Error de conexión');
      }

      setIsTyping(false); // Stop typing indicator because the stream started
      const msgId = Date.now().toString();
      setMessages(prev => [...prev, { id: msgId, role: "model", text: "" }]);

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader available");

      const decoder = new TextDecoder("utf-8");
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunkStr = decoder.decode(value, { stream: true });
        const lines = chunkStr.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '').trim();
            if (dataStr === '[DONE]') continue;
            
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.text) {
                fullText += parsed.text;
                setMessages(prev => prev.map(m => m.id === msgId ? { ...m, text: fullText } : m));
              }
            } catch (e) {
              if (e instanceof Error && e.message !== "Unexpected end of JSON input") {
                // If it's the backend pushing an {error: ...} wait...
                // Actually JSON.parse failing is fine, but re-throwing parsed.error should be caught by outer catch
                if (e.message !== "Unexpected end of JSON input" && !e.message.includes("JSON")) {
                   throw e;
                }
              }
            }
          }
        }
      }
    } catch (err: any) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: "model",
        text: "¡Sacrebleu! Una tormenta ha cortado los enlaces del telégrafo óptico con el Estado Mayor. Reagrupa tus pensamientos e inténtalo de nuevo, cadete.",
        isError: true
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleTeatros = () => {
    setInputValue("Solicito revisar los Teatros de Operaciones disponibles.");
    setTimeout(() => {
      document.getElementById('submit-btn')?.click();
    }, 100);
  };

  return (
    <div className="flex h-screen w-full bg-[#F4F1EA] text-[#1A1A1A] font-sans overflow-hidden">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-72 bg-[#003366] flex-col border-r-4 border-[#C5A021] shadow-2xl z-20 shrink-0">
        <div className="p-6 border-b border-[#C5A021]/30">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-[#C5A021] rounded-full flex items-center justify-center shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-[#003366]" fill="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8" stroke="#1A1A1A" strokeWidth="1"/>
              </svg>
            </div>
            <h1 className="text-[#C5A021] font-serif font-bold text-xl leading-tight">EL TERCER<br/>BOTÓN</h1>
          </div>
          <p className="text-[10px] text-[#C5A021]/70 uppercase tracking-[0.2em] font-semibold italic">Estado Mayor - Historia</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-6">
          <div>
            <h2 className="text-[11px] text-[#C5A021] font-bold uppercase tracking-widest mb-4 opacity-50">Acciones</h2>
            <div className="space-y-2">
              <button 
                onClick={handleTeatros}
                className="w-full text-left bg-[#C5A021]/10 border-l-2 border-[#C5A021] p-3 cursor-pointer hover:bg-[#C5A021]/20 transition-colors">
                <p className="text-xs text-white font-bold">Teatros de Operaciones</p>
                <p className="text-[10px] text-[#C5A021]">Revisar opciones</p>
              </button>
            </div>
          </div>
        </nav>
      </aside>

      <main className="flex-1 flex flex-col relative min-w-0">
        <header className="h-20 bg-white border-b-2 border-gray-200 flex items-center justify-between px-6 md:px-10 shadow-sm shrink-0 z-10">
          <div className="md:hidden flex items-center gap-2">
            <h2 className="font-serif italic text-xl text-[#003366]">El Tercer Botón</h2>
          </div>
          <div className="hidden md:block">
            <h2 className="font-serif italic text-2xl text-[#003366]">Misión de Estado Mayor</h2>
          </div>
          <div className="flex gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Estado de Conexión</span>
              <span className="text-xs text-green-600 font-bold flex items-center gap-1">
                <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
                TELÉGRAFO ACTIVO
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-10 space-y-6 overflow-y-auto bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] scroll-smooth">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                key={msg.id}
                className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'model' && !msg.isError ? (
                  <div className="max-w-2xl bg-white border-l-4 border-[#C5A021] p-6 shadow-md rounded-r-lg w-full">
                    <p className="text-[10px] font-bold text-[#C5A021] uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Target className="w-3 h-3" />
                      [ EL TERCER BOTÓN ]
                    </p>
                    <div className="font-serif text-lg leading-relaxed text-gray-800 markdown-body">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  </div>
                ) : msg.role === 'user' ? (
                  <div className="max-w-xl bg-[#003366] p-6 shadow-xl rounded-2xl rounded-tr-none w-full">
                    <p className="text-white font-medium">
                      {msg.text}
                    </p>
                  </div>
                ) : (
                  <div className="max-w-2xl bg-red-50 border-l-4 border-red-800 p-6 shadow-md rounded-r-lg w-full text-red-900">
                    <p className="text-[10px] font-bold text-red-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Target className="w-3 h-3" />
                      [ ERROR DE CONEXIÓN ]
                    </p>
                    <div className="font-serif text-lg leading-relaxed">
                      {msg.text}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isTyping && (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start opacity-70"
            >
              <div className="max-w-2xl bg-white border-l-4 border-[#C5A021] p-6 shadow-sm rounded-r-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-[#C5A021] rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-[#C5A021] rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-1.5 h-1.5 bg-[#C5A021] rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                  </div>
                  <span className="text-[10px] italic font-serif text-[#003366]">El botón está analizando el mensaje...</span>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={chatEndRef} className="h-4" />
        </div>

        <footer className="p-4 md:p-8 bg-[#F4F1EA] border-t-2 border-gray-200 z-20 shrink-0">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <input 
                type="text" 
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isTyping}
                placeholder="Escribe tu despacho militar..." 
                className="w-full bg-white border-2 border-[#003366]/20 rounded-xl px-6 py-4 focus:border-[#C5A021] focus:ring-4 focus:ring-[#C5A021]/10 outline-none transition-all shadow-inner font-medium text-gray-700 disabled:opacity-50 disabled:bg-gray-50"
                autoComplete="off" 
                required
              />
            </div>
            <button 
              type="submit" 
              id="submit-btn"
              disabled={isTyping || !inputValue.trim()}
              className="bg-[#003366] text-white px-8 py-4 sm:py-0 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-[#002a55] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5 text-[#C5A021]" />
              <span className="hidden sm:inline">ENVIAR</span>
            </button>
          </form>
          <div className="mt-3 text-center hidden sm:block">
            <p className="text-[9px] text-gray-400 uppercase tracking-[0.3em]">Arquitectura BFF Segura • Powered by Gemini AI</p>
          </div>
        </footer>
      </main>
    </div>
  );
}

