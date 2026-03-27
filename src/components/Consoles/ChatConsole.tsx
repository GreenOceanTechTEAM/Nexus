import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Paperclip, 
  Mic, 
  Search, 
  MapPin, 
  BrainCircuit, 
  Activity,
  Terminal,
  Volume2, 
  Loader2,
  Trash2,
  Plus,
  Globe,
  MoreVertical,
  X,
  FileText,
  Sparkles,
  MessageSquare,
  Image as ImageIcon,
  Video as VideoIcon,
  Menu
} from 'lucide-react';
import { GoogleGenAI, GenerateContentResponse, ThinkingLevel, Modality } from "@google/genai";
import { auth, db } from '../../firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, getDocs, limit } from 'firebase/firestore';
import { useCollectionData } from 'react-firebase-hooks/firestore';
import { ChatMessage, ChatSession, Persona, KnowledgeBase } from '../../types';
import { cn } from '../../lib/utils';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../ui/dropdown-menu';

interface ChatConsoleProps {
  userProfile: any;
}

export function ChatConsole({ userProfile }: ChatConsoleProps) {
  const [input, setInput] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemini-3-flash-preview');
  const [useSearch, setUseSearch] = useState(false);
  const [useMaps, setUseMaps] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [useCodeExecution, setUseCodeExecution] = useState(false);
  const [sessionUrls, setSessionUrls] = useState<string[]>([]);
  const [urlContents, setUrlContents] = useState<{ [url: string]: string }>({});
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [attachments, setAttachments] = useState<any[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [selectedKB, setSelectedKB] = useState<string | null>(null);
  const [promptHistory, setPromptHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (auth.currentUser) {
      const q = query(
        collection(db, 'users', auth.currentUser.uid, 'chats'),
        orderBy('lastMessageAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession));
        setSessions(docs);
        if (docs.length > 0 && !activeSessionId) {
          setActiveSessionId(docs[0].id);
        }
      });

      // Fetch personas
      const pq = query(collection(db, 'users', auth.currentUser.uid, 'personas'));
      onSnapshot(pq, (snapshot) => {
        setPersonas(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Persona)));
      });

      // Fetch Knowledge Bases
      const kbq = query(collection(db, 'users', auth.currentUser.uid, 'knowledgeBases'));
      onSnapshot(kbq, (snapshot) => {
        setKnowledgeBases(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as KnowledgeBase)));
      });

      return () => unsubscribe();
    }
  }, [auth.currentUser]);

  useEffect(() => {
    if (activeSessionId && auth.currentUser) {
      const q = query(
        collection(db, 'users', auth.currentUser.uid, 'chats', activeSessionId, 'messages'),
        orderBy('timestamp', 'asc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage)));
      });
      return () => unsubscribe();
    }
  }, [activeSessionId, auth.currentUser]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  const createNewSession = async () => {
    if (!auth.currentUser) return;
    const newSession = {
      userId: auth.currentUser.uid,
      title: 'New Conversation',
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'chats'), newSession);
    setActiveSessionId(docRef.id);
  };

  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const fetchUrlContent = async (url: string) => {
    if (urlContents[url]) return;
    setIsFetchingUrl(true);
    try {
      const response = await fetch('/api/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      if (!response.ok) throw new Error('Failed to fetch URL');
      const data = await response.json();
      setUrlContents(prev => ({ ...prev, [url]: data.text }));
      toast.success(`URL_CONTENT_PARSED: ${data.title.slice(0, 20)}...`);
    } catch (err) {
      console.error(err);
      toast.error(`FAILED_TO_FETCH_URL: ${url}`);
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleAddUrl = async () => {
    const url = urlInput.trim();
    if (!url) return;
    if (!isValidUrl(url)) {
      toast.error("INVALID_URL_FORMAT");
      return;
    }
    if (sessionUrls.includes(url)) {
      toast.error("URL_ALREADY_IN_CONTEXT");
      return;
    }
    setSessionUrls(prev => [...prev, url]);
    setUrlInput('');
    await fetchUrlContent(url);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64Data = event.target?.result?.toString().split(',')[1];
          const previewUrl = event.target?.result?.toString();
          if (base64Data && previewUrl) {
            setAttachments(prev => [...prev, {
              name: `Voice_${new Date().getTime()}.wav`,
              type: 'audio/wav',
              data: base64Data,
              preview: previewUrl
            }]);
          }
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.info("RECORDING_STARTED");
    } catch (err) {
      console.error("Recording failed", err);
      toast.error("MICROPHONE_ACCESS_DENIED");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success("RECORDING_CAPTURED");
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachments(prev => [...prev, {
          name: file.name,
          type: file.type,
          data: event.target?.result?.toString().split(',')[1],
          preview: event.target?.result?.toString()
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const sendMessage = async () => {
    if ((!input.trim() && attachments.length === 0) || !activeSessionId || !auth.currentUser) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
      attachments: attachments.map(a => ({ type: a.type.split('/')[0], url: a.preview, mimeType: a.type }))
    };

    setInput('');
    setAttachments([]);
    setPromptHistory(prev => [input, ...prev.filter(p => p !== input)].slice(0, 10));
    setIsLoading(true);

    try {
      // Save user message
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'chats', activeSessionId, 'messages'), userMessage);

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const parts: any[] = [{ text: input }];
      attachments.forEach(a => {
        parts.push({
          inlineData: {
            data: a.data,
            mimeType: a.type
          }
        });
      });

      const tools: any[] = [];
      if (useSearch) tools.push({ googleSearch: {} });
      if (useMaps) tools.push({ googleMaps: {} });
      if (useCodeExecution) tools.push({ codeExecution: {} });

      const persona = personas.find(p => p.id === selectedPersona);
      let systemInstruction = persona ? persona.systemInstruction : "You are a helpful AI assistant.";

      // RAG Context
      const allUrls = [...sessionUrls];
      if (selectedKB) {
        const kb = knowledgeBases.find(k => k.id === selectedKB);
        if (kb) allUrls.push(...kb.urls);
      }

      if (allUrls.length > 0) {
        tools.push({ urlContext: {} });
        const contextText = allUrls.map(url => `CONTENT FROM ${url}:\n${urlContents[url] || 'No content fetched yet.'}`).join('\n\n');
        systemInstruction += `\n\nUse the following URL content as context for your response:\n${contextText}`;
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: { parts },
        config: {
          systemInstruction,
          tools: tools.length > 0 ? tools : undefined,
          thinkingConfig: useThinking ? { thinkingLevel: ThinkingLevel.HIGH } : undefined,
        }
      });

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: response.text || "I couldn't generate a response.",
        timestamp: new Date().toISOString(),
        groundingMetadata: response.candidates?.[0]?.groundingMetadata
      };

      await addDoc(collection(db, 'users', auth.currentUser.uid, 'chats', activeSessionId, 'messages'), aiMessage);
    } catch (err) {
      console.error(err);
      toast.error("Failed to send message");
    } finally {
      setIsLoading(false);
    }
  };

  const playTTS = async (text: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
        audio.play();
      }
    } catch (err) {
      toast.error("TTS failed");
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-6">
            <div className="w-16 h-16 bg-primary/5 rounded-none flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black uppercase tracking-tighter">Nexus Core</h3>
              <p className="text-xs text-muted-foreground uppercase tracking-widest">
                Neural interface active. Ready for input.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1">
              <Badge variant="secondary" className="px-2 py-0.5 rounded-none text-[10px] uppercase font-bold">Search</Badge>
              <Badge variant="secondary" className="px-2 py-0.5 rounded-none text-[10px] uppercase font-bold">Maps</Badge>
              <Badge variant="secondary" className="px-2 py-0.5 rounded-none text-[10px] uppercase font-bold">Code</Badge>
            </div>
          </div>
        )}
        
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "flex flex-col max-w-[85%] lg:max-w-[70%]",
              msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
            )}
          >
            <div className={cn(
              "px-3 py-2 rounded-none text-sm shadow-sm",
              msg.role === 'user' 
                ? "bg-primary text-primary-foreground" 
                : "bg-card border border-border/50 text-card-foreground"
            )}>
              <div className="markdown-body prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
              
              {msg.groundingMetadata?.groundingChunks && (
                <GroundingDisplay metadata={msg.groundingMetadata} />
              )}
              
              {msg.attachments && msg.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {msg.attachments.map((att, i) => (
                    <Card key={i} className="overflow-hidden border-none bg-black/5 w-24 h-24">
                      {att.type === 'image' ? (
                        <img src={att.url} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileText className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground mt-1 px-2">
              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </motion.div>
        ))}
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
              <BrainCircuit className="w-4 h-4 text-primary" />
            </div>
            <div className="bg-card border border-border/50 px-3 py-2 rounded-none shadow-sm">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-background/80 backdrop-blur-xl border-t align items-center">
        <div className="max-w-4xl mx-auto space-y-3 align items-center">
          {/* Quick Tools */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
            <Button 
              variant={useSearch ? "default" : "outline"} 
              size="sm" 
              onClick={() => setUseSearch(!useSearch)}
              className="rounded-none h-auto py-1 px-2 flex flex-col items-center gap-0.5 min-w-[44px]"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="text-[7px] uppercase font-black tracking-tighter">Search</span>
            </Button>
            <Button 
              variant={useMaps ? "default" : "outline"} 
              size="sm" 
              onClick={() => setUseMaps(!useMaps)}
              className="rounded-none h-auto py-1 px-2 flex flex-col items-center gap-0.5 min-w-[44px]"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span className="text-[7px] uppercase font-black tracking-tighter">Maps</span>
            </Button>
            <Button 
              variant={useCodeExecution ? "default" : "outline"} 
              size="sm" 
              onClick={() => setUseCodeExecution(!useCodeExecution)}
              className="rounded-none h-auto py-1 px-2 flex flex-col items-center gap-0.5 min-w-[44px]"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="text-[7px] uppercase font-black tracking-tighter">Code</span>
            </Button>
            <Button 
              variant={useThinking ? "default" : "outline"} 
              size="sm" 
              onClick={() => setUseThinking(!useThinking)}
              className="rounded-none h-auto py-1 px-2 flex flex-col items-center gap-0.5 min-w-[44px]"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span className="text-[7px] uppercase font-black tracking-tighter">Think</span>
            </Button>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="outline" size="sm" className="rounded-none h-auto py-1 px-2 flex flex-col items-center gap-0.5 min-w-[44px]">
                  {selectedModel.includes('flash') ? <Plus className="w-3.5 h-3.5 rotate-45" /> : <Plus className="w-3.5 h-3.5" />}
                  <span className="text-[7px] uppercase font-black tracking-tighter">
                    {selectedModel.includes('flash') ? 'Flash' : 'Pro'}
                  </span>
                </Button>
              } />
              <DropdownMenuContent align="end" className="rounded-none">
                <DropdownMenuItem onClick={() => setSelectedModel('gemini-3-flash-preview')} className="text-[10px] uppercase font-bold">Flash 3.0</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSelectedModel('gemini-3.1-pro-preview')} className="text-[10px] uppercase font-bold">Pro 3.1</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((att, i) => (
                <div key={i} className="relative group">
                  <img src={att.preview} className="w-12 h-12 rounded-xl object-cover border shadow-sm" />
                  <button 
                    onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 shadow-md"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="relative flex items-end gap-2 bg-secondary/50 rounded-none p-1.5 pl-3 border border-transparent focus-within:border-primary/20 focus-within:bg-background transition-all shadow-sm">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded-none hover:bg-primary/5"
            >
              <Paperclip className="w-4 h-4" />
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple className="hidden" />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message Nexus..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-1.5 resize-none max-h-40 min-h-[32px] outline-none"
              rows={1}
            />
            <div className="flex items-center gap-1">
              <button 
                onClick={toggleRecording}
                className={cn(
                  "p-1.5 rounded-none transition-all",
                  isRecording ? "bg-destructive/10 text-destructive animate-pulse" : "text-muted-foreground hover:text-primary hover:bg-primary/5"
                )}
              >
                <Mic className="w-4 h-4" />
              </button>
              <Button
                onClick={sendMessage}
                disabled={isLoading || (!input.trim() && attachments.length === 0)}
                size="icon"
                className="rounded-none h-8 w-8 shadow-lg"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GroundingDisplay({ metadata }: { metadata: any }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const chunks = metadata.groundingChunks || [];

  const webLinks = chunks.filter((c: any) => c.web).map((c: any) => c.web);
  const mapLinks = chunks.filter((c: any) => c.maps).map((c: any) => c.maps);

  if (webLinks.length === 0 && mapLinks.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-border/50 space-y-2">
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-xs font-semibold text-primary hover:underline transition-all"
      >
        <Globe className="w-3.5 h-3.5" /> 
        <span>Sources ({webLinks.length + mapLinks.length})</span>
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          className="ml-auto text-muted-foreground"
        >
          <Menu className="w-3 h-3" />
        </motion.span>
      </button>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden space-y-1"
          >
            {webLinks.length > 0 && (
              <div className="grid grid-cols-1 gap-1">
                {webLinks.map((link: any, i: number) => (
                  <a 
                    key={i} 
                    href={link.uri} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-2 bg-secondary/30 rounded-none hover:bg-secondary/50 transition-all border border-transparent hover:border-border"
                  >
                    <div className="w-6 h-6 bg-background rounded-none flex items-center justify-center shrink-0 shadow-sm">
                      <Globe className="w-3 h-3 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate uppercase tracking-tighter">
                        {link.title || 'Source'}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate uppercase tracking-widest">
                        {new URL(link.uri).hostname}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
            {mapLinks.length > 0 && (
              <div className="grid grid-cols-1 gap-1">
                {mapLinks.map((link: any, i: number) => (
                  <a 
                    key={i} 
                    href={link.uri} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-2 bg-secondary/30 rounded-none hover:bg-secondary/50 transition-all border border-transparent hover:border-border"
                  >
                    <div className="w-6 h-6 bg-background rounded-none flex items-center justify-center shrink-0 shadow-sm">
                      <MapPin className="w-3 h-3 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate uppercase tracking-tighter">
                        {link.title || 'Location'}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate uppercase tracking-widest">
                        Google Maps
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
