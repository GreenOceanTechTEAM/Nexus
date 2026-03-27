import React, { useState, useRef } from 'react';
import { 
  Image as ImageIcon, 
  Video as VideoIcon, 
  Sparkles, 
  Download, 
  Maximize2, 
  Loader2,
  Settings2,
  Play,
  Upload,
  X,
  ChevronRight,
  History
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';

export function MediaConsole() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedMedia, setGeneratedMedia] = useState<{ type: 'image' | 'video', url: string, prompt: string }[]>([]);
  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [imageSize, setImageSize] = useState('1K');
  const [resolution, setResolution] = useState('1080p');
  const [uploadImage, setUploadImage] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const checkApiKey = async () => {
    // @ts-ignore
    if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
      setHasKey(true);
      return true;
    } else {
      // @ts-ignore
      if (window.aistudio) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
        setHasKey(true);
        return true;
      }
    }
    return false;
  };

  const generateImage = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      await checkApiKey();
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio as any,
            imageSize: imageSize as any
          }
        }
      });

      let imageUrl = '';
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        setGeneratedMedia(prev => [{ type: 'image', url: imageUrl, prompt }, ...prev]);
        toast.success("Image generated successfully!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate image");
    } finally {
      setIsGenerating(false);
    }
  };

  const generateVideo = async () => {
    if (!prompt.trim() && !uploadImage) return;
    setIsGenerating(true);
    try {
      await checkApiKey();
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        image: uploadImage ? {
          imageBytes: uploadImage.split(',')[1],
          mimeType: 'image/png'
        } : undefined,
        config: {
          numberOfVideos: 1,
          resolution: resolution as any,
          aspectRatio: aspectRatio as any
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY! },
        });
        const blob = await response.blob();
        const videoUrl = URL.createObjectURL(blob);
        setGeneratedMedia(prev => [{ type: 'video', url: videoUrl, prompt }, ...prev]);
        toast.success("Video generated successfully!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate video");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadImage(event.target?.result?.toString() || null);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="h-full flex flex-col bg-background overflow-y-auto custom-scrollbar">
      <div className="max-w-6xl mx-auto w-full p-4 lg:p-8 space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Media Studio</h1>
            <p className="text-muted-foreground">Create stunning visuals and cinematic sequences with AI.</p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="rounded-none h-7 px-2 text-[10px] uppercase font-bold gap-1.5">
              <History className="w-3.5 h-3.5" />
              History
            </Button>
            <Button variant="outline" size="sm" className="rounded-none h-7 px-2 text-[10px] uppercase font-bold gap-1.5">
              <Settings2 className="w-3.5 h-3.5" />
              Settings
            </Button>
          </div>
        </div>

        <Tabs defaultValue="image" className="w-full" onValueChange={(v) => setMode(v as any)}>
          <TabsList className="bg-secondary/50 p-0.5 rounded-none h-10 mb-6">
            <TabsTrigger value="image" className="rounded-none h-full px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm gap-2 text-[10px] uppercase font-bold">
              <ImageIcon className="w-3.5 h-3.5" />
              Image Studio
            </TabsTrigger>
            <TabsTrigger value="video" className="rounded-none h-full px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm gap-2 text-[10px] uppercase font-bold">
              <VideoIcon className="w-3.5 h-3.5" />
              Video Studio
            </TabsTrigger>
          </TabsList>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Controls Column */}
            <div className="lg:col-span-1 space-y-4">
              <Card className="rounded-none border-none bg-secondary/30 shadow-none">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-black uppercase tracking-widest">Config</CardTitle>
                  <CardDescription className="text-[10px] uppercase tracking-tighter">Neural parameters</CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest px-1">Ratio</label>
                    <div className="grid grid-cols-2 gap-1">
                      {['1:1', '16:9', '9:16', '4:3'].map((ratio) => (
                        <Button
                          key={ratio}
                          variant={aspectRatio === ratio ? "default" : "outline"}
                          size="sm"
                          onClick={() => setAspectRatio(ratio)}
                          className="rounded-none h-8 text-[10px] font-bold"
                        >
                          {ratio}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <Separator className="bg-border/50" />

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest px-1">
                      {mode === 'image' ? 'Quality' : 'Res'}
                    </label>
                    <div className="grid grid-cols-1 gap-1">
                      {mode === 'image' ? (
                        ['1K', '2K', '4K'].map((size) => (
                          <Button
                            key={size}
                            variant={imageSize === size ? "default" : "outline"}
                            size="sm"
                            onClick={() => setImageSize(size)}
                            className="rounded-none h-8 justify-between px-3 text-[10px] font-bold"
                          >
                            <span>{size}</span>
                            {imageSize === size && <Sparkles className="w-3 h-3" />}
                          </Button>
                        ))
                      ) : (
                        ['720p', '1080p'].map((res) => (
                          <Button
                            key={res}
                            variant={resolution === res ? "default" : "outline"}
                            size="sm"
                            onClick={() => setResolution(res)}
                            className="rounded-none h-8 justify-between px-3 text-[10px] font-bold"
                          >
                            <span>{res}</span>
                            {resolution === res && <Sparkles className="w-3 h-3" />}
                          </Button>
                        ))
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {uploadImage && (
                <Card className="rounded-none border-none bg-primary/5 overflow-hidden">
                  <div className="relative aspect-video">
                    <img src={uploadImage} className="w-full h-full object-cover" />
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="absolute top-1 right-1 rounded-none h-6 w-6"
                      onClick={() => setUploadImage(null)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                  <CardContent className="p-2">
                    <p className="text-[8px] font-black text-primary uppercase tracking-widest">Ref Active</p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Prompt Column */}
            <div className="lg:col-span-2 space-y-4">
              <Card className="rounded-none border-none shadow-xl shadow-primary/5 overflow-hidden">
                <div className="p-4 lg:p-6 space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                      <Sparkles className="w-3 h-3 text-primary" />
                      Neural Prompt
                    </label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder={mode === 'image' ? "Describe your vision..." : "Describe the motion..."}
                      className="w-full bg-secondary/50 border-none rounded-none p-4 text-sm focus:ring-1 focus:ring-primary/20 min-h-[120px] resize-none outline-none transition-all"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button 
                      variant="secondary" 
                      size="lg" 
                      className="rounded-none h-12 flex-1 gap-2 text-xs font-bold uppercase tracking-widest"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="w-4 h-4" />
                      Ref
                      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
                    </Button>
                    <Button 
                      size="lg" 
                      className="rounded-none h-12 flex-1 gap-2 text-xs font-bold uppercase tracking-widest shadow-lg shadow-primary/20"
                      onClick={mode === 'image' ? generateImage : generateVideo}
                      disabled={isGenerating || (!prompt.trim() && !uploadImage)}
                    >
                      {isGenerating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      Generate
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Results Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-black uppercase tracking-widest">Creations</h3>
                  <Badge variant="outline" className="rounded-none text-[10px] font-bold">{generatedMedia.length}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <AnimatePresence>
                    {isGenerating && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="aspect-square rounded-none bg-secondary/50 flex flex-col items-center justify-center gap-2 border border-dashed border-primary/20"
                      >
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <p className="text-[8px] font-black uppercase tracking-widest animate-pulse">Processing...</p>
                      </motion.div>
                    )}
                    {generatedMedia.map((media, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="group relative rounded-none overflow-hidden aspect-square bg-secondary shadow-sm"
                      >
                        {media.type === 'image' ? (
                          <img src={media.url} className="w-full h-full object-cover" />
                        ) : (
                          <video src={media.url} className="w-full h-full object-cover" controls />
                        )}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-4 text-center">
                          <div className="flex gap-1">
                            <Button size="icon" variant="secondary" className="rounded-none h-8 w-8">
                              <Download className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant="secondary" className="rounded-none h-8 w-8">
                              <Maximize2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
