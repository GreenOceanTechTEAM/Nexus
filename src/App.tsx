import React, { useState, useEffect } from 'react';
import { auth, googleProvider, db } from './firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, getDocFromServer } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { ChatConsole } from './components/Consoles/ChatConsole';
import { MediaConsole } from './components/Consoles/MediaConsole';
import { LiveConsole } from './components/Consoles/LiveConsole';
import { AdminConsole } from './components/Consoles/AdminConsole';
import { SettingsConsole } from './components/Consoles/SettingsConsole';
import { Toaster } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LogIn, 
  MessageSquare, 
  Image as ImageIcon, 
  Mic, 
  Shield, 
  Settings, 
  LogOut,
  Menu,
  User,
  Bell,
  Search,
  Plus,
  Moon,
  Sun
} from 'lucide-react';
import { UserProfile } from './types';
import { cn } from './lib/utils';
import { Button } from './components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './components/ui/avatar';
import { Separator } from './components/ui/separator';
import { Sheet, SheetContent, SheetTrigger } from './components/ui/sheet';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [activeConsole, setActiveConsole] = useState('chat');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  }, []);

  useEffect(() => {
    if (user) {
      const fetchProfile = async () => {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserProfile(docSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'User',
            photoURL: user.photoURL || '',
            role: user.email === 'vapionline123@gmail.com' ? 'admin' : 'user',
            createdAt: new Date().toISOString(),
          };
          await setDoc(docRef, newProfile);
          setUserProfile(newProfile);
        }
      };
      fetchProfile();
    } else {
      setUserProfile(null);
    }
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login failed", err);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full mb-4"
        />
        <p className="text-muted-foreground font-medium animate-pulse">Loading Nexus...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Card className="m3-card overflow-hidden border-none shadow-none">
            <div className="h-24 bg-primary flex items-center justify-center">
              <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-none flex items-center justify-center border border-white/20">
                <Shield className="w-6 h-6 text-white" />
              </div>
            </div>
            <CardHeader className="text-center pt-6">
              <CardTitle className="text-2xl font-bold tracking-tighter uppercase">Nexus AI</CardTitle>
              <CardDescription className="text-sm">
                Intelligent Orchestration Platform
              </CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-8">
              <Button 
                onClick={handleLogin}
                className="w-full h-12 text-sm font-bold rounded-none shadow-none hover:bg-primary/90 transition-all uppercase tracking-widest"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign in with Google
              </Button>
              <p className="mt-6 text-center text-xs text-muted-foreground">
                By signing in, you agree to our Terms of Service and Privacy Policy.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'chat', icon: MessageSquare, label: 'Chat' },
    { id: 'media', icon: ImageIcon, label: 'Media' },
    { id: 'live', icon: Mic, label: 'Live' },
    { id: 'admin', icon: Shield, label: 'Admin' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="h-screen w-screen flex bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r bg-card/50 backdrop-blur-xl">
        <div className="p-4 flex items-center gap-3 border-b">
          <div className="w-8 h-8 bg-primary rounded-none flex items-center justify-center shadow-none">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-black tracking-tighter uppercase">Nexus</span>
        </div>
        
        <nav className="flex-1 px-2 space-y-1 mt-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveConsole(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-none transition-all duration-200 group text-sm uppercase tracking-wider",
                activeConsole === item.id 
                  ? "bg-primary text-primary-foreground font-bold" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <item.icon className={cn("w-4 h-4", activeConsole === item.id ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-2 mt-auto">
          <Card className="bg-secondary/30 border border-border/50 rounded-none overflow-hidden">
            <CardContent className="p-3 flex items-center gap-3">
              <Avatar className="h-8 w-8 rounded-none border border-border/50">
                <AvatarImage src={userProfile?.photoURL} />
                <AvatarFallback className="rounded-none">{userProfile?.displayName?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate uppercase tracking-tighter">{userProfile?.displayName}</p>
                <p className="text-[10px] text-muted-foreground truncate">{userProfile?.email}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="h-8 w-8 rounded-none hover:bg-destructive/10 hover:text-destructive">
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top App Bar */}
        <header className="h-12 border-b bg-background/80 backdrop-blur-xl flex items-center justify-between px-4 lg:px-6 z-50">
          <div className="flex items-center gap-3">
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
              <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden rounded-none h-8 w-8" />}>
                <Menu className="w-4 h-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 rounded-none border-r">
                <div className="p-4 flex items-center gap-3 border-b">
                  <div className="w-8 h-8 bg-primary rounded-none flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <span className="text-lg font-black tracking-tighter uppercase">Nexus</span>
                </div>
                <nav className="px-2 space-y-1 mt-4">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveConsole(item.id);
                        setIsSidebarOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-none transition-all text-sm uppercase tracking-wider",
                        activeConsole === item.id 
                          ? "bg-primary text-primary-foreground font-bold" 
                          : "text-muted-foreground hover:bg-secondary"
                      )}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
            <h2 className="text-sm font-black uppercase tracking-widest lg:text-base">
              {navItems.find(i => i.id === activeConsole)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              className="rounded-none h-8 w-8"
              onClick={() => setIsDarkMode(!isDarkMode)}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" size="icon" className="rounded-none h-8 w-8 hidden sm:flex">
              <Search className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-none h-8 w-8">
              <Bell className="w-4 h-4" />
            </Button>
            <Avatar className="h-6 w-6 lg:hidden rounded-none border border-border/50">
              <AvatarImage src={userProfile?.photoURL} />
              <AvatarFallback className="rounded-none text-[10px]">{userProfile?.displayName?.charAt(0)}</AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Content View */}
        <main className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeConsole}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="h-full w-full"
            >
              {activeConsole === 'chat' && <ChatConsole userProfile={userProfile} />}
              {activeConsole === 'media' && <MediaConsole />}
              {activeConsole === 'live' && <LiveConsole />}
              {activeConsole === 'admin' && <AdminConsole userProfile={userProfile} />}
              {activeConsole === 'settings' && <SettingsConsole />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden h-12 border-t bg-background/80 backdrop-blur-xl flex items-center justify-around px-2 pb-safe">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveConsole(item.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-all duration-300 relative",
                activeConsole === item.id ? "text-primary" : "text-muted-foreground"
              )}
            >
              <div className={cn(
                "p-1 transition-all duration-300",
                activeConsole === item.id ? "bg-primary/5 scale-105" : ""
              )}>
                <item.icon className={cn("w-4 h-4", activeConsole === item.id ? "fill-primary/10" : "")} />
              </div>
              <span className="text-[8px] font-black uppercase tracking-tighter">{item.label}</span>
              {activeConsole === item.id && (
                <motion.div 
                  layoutId="bottom-nav-indicator"
                  className="absolute -top-[1px] left-1/4 right-1/4 h-0.5 bg-primary"
                />
              )}
            </button>
          ))}
        </nav>
      </div>
      <Toaster position="top-center" richColors />
    </div>
  );
}
