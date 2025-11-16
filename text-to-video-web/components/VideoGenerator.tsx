"use client";

import { useState, useRef, useEffect } from "react";

interface Slide {
  id: string;
  text: string;
  duration: number;
}

interface VideoSettings {
  fontSize: number;
  fontFamily: string;
  textColor: string;
  backgroundColor: string;
  animation: "fade" | "slide" | "typewriter" | "zoom";
  width: number;
  height: number;
}

export default function VideoGenerator() {
  const [slides, setSlides] = useState<Slide[]>([
    { id: "1", text: "Welcome to Text to Video", duration: 3 },
  ]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [settings, setSettings] = useState<VideoSettings>({
    fontSize: 48,
    fontFamily: "Arial",
    textColor: "#ffffff",
    backgroundColor: "#1e293b",
    animation: "fade",
    width: 1280,
    height: 720,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const addSlide = () => {
    const newSlide: Slide = {
      id: Date.now().toString(),
      text: "New slide text",
      duration: 3,
    };
    setSlides([...slides, newSlide]);
  };

  const updateSlide = (id: string, field: keyof Slide, value: string | number) => {
    setSlides(slides.map(slide => 
      slide.id === id ? { ...slide, [field]: value } : slide
    ));
  };

  const deleteSlide = (id: string) => {
    if (slides.length > 1) {
      setSlides(slides.filter(slide => slide.id !== id));
    }
  };

  const drawFrame = (
    ctx: CanvasRenderingContext2D,
    text: string,
    progress: number,
    animation: string
  ) => {
    const { width, height } = settings;
    
    // Clear canvas
    ctx.fillStyle = settings.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Set text properties
    ctx.fillStyle = settings.textColor;
    ctx.font = `${settings.fontSize}px ${settings.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Apply animation
    ctx.save();
    
    switch (animation) {
      case "fade":
        ctx.globalAlpha = progress;
        ctx.fillText(text, width / 2, height / 2);
        break;
        
      case "slide":
        const slideX = width / 2 + (1 - progress) * width;
        ctx.fillText(text, slideX, height / 2);
        break;
        
      case "typewriter":
        const visibleChars = Math.floor(text.length * progress);
        ctx.fillText(text.substring(0, visibleChars), width / 2, height / 2);
        break;
        
      case "zoom":
        const scale = 0.5 + (progress * 0.5);
        ctx.translate(width / 2, height / 2);
        ctx.scale(scale, scale);
        ctx.fillText(text, 0, 0);
        break;
        
      default:
        ctx.fillText(text, width / 2, height / 2);
    }
    
    ctx.restore();
  };

  const previewSlide = (slideIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const slide = slides[slideIndex];
    if (!slide) return;

    let startTime = Date.now();
    const duration = slide.duration * 1000;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      drawFrame(ctx, slide.text, progress, settings.animation);

      if (progress < 1 && isPlaying) {
        requestAnimationFrame(animate);
      } else {
        setIsPlaying(false);
      }
    };

    animate();
  };

  const generateVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsGenerating(true);
    setProgress(0);
    chunksRef.current = [];

    const stream = canvas.captureStream(30); // 30 FPS
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp9",
    });

    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement("a");
      a.href = url;
      a.download = `text-video-${Date.now()}.webm`;
      a.click();
      
      URL.revokeObjectURL(url);
      setIsGenerating(false);
      setProgress(100);
    };

    mediaRecorder.start();

    // Render all slides
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let totalDuration = 0;
    for (const slide of slides) {
      totalDuration += slide.duration;
    }

    let currentTime = 0;

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const slideDuration = slide.duration * 1000;
      const startTime = Date.now();

      await new Promise<void>((resolve) => {
        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / slideDuration, 1);

          drawFrame(ctx, slide.text, progress, settings.animation);

          currentTime += 1 / 30;
          setProgress((currentTime / totalDuration) * 100);

          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            resolve();
          }
        };
        animate();
      });
    }

    mediaRecorder.stop();
  };

  useEffect(() => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx && slides[currentSlideIndex]) {
        drawFrame(ctx, slides[currentSlideIndex].text, 1, settings.animation);
      }
    }
  }, [currentSlideIndex, slides, settings]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Panel - Slides */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-slate-800">Slides</h2>
            <button
              onClick={addSlide}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              + Add Slide
            </button>
          </div>
          
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {slides.map((slide, index) => (
              <div
                key={slide.id}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  currentSlideIndex === index
                    ? "border-blue-500 bg-blue-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
                onClick={() => setCurrentSlideIndex(index)}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-slate-600">
                    Slide {index + 1}
                  </span>
                  {slides.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSlide(slide.id);
                      }}
                      className="text-red-500 hover:text-red-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <textarea
                  value={slide.text}
                  onChange={(e) => updateSlide(slide.id, "text", e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full p-2 text-sm border border-slate-200 rounded resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
                <div className="mt-2 flex items-center gap-2">
                  <label className="text-xs text-slate-600">Duration:</label>
                  <input
                    type="number"
                    value={slide.duration}
                    onChange={(e) => updateSlide(slide.id, "duration", parseFloat(e.target.value))}
                    onClick={(e) => e.stopPropagation()}
                    min="0.5"
                    step="0.5"
                    className="w-20 px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-xs text-slate-600">seconds</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Settings Panel */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">Settings</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Animation
              </label>
              <select
                value={settings.animation}
                onChange={(e) => setSettings({ ...settings, animation: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="fade">Fade In</option>
                <option value="slide">Slide In</option>
                <option value="typewriter">Typewriter</option>
                <option value="zoom">Zoom In</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Font Size: {settings.fontSize}px
              </label>
              <input
                type="range"
                min="24"
                max="120"
                value={settings.fontSize}
                onChange={(e) => setSettings({ ...settings, fontSize: parseInt(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Font Family
              </label>
              <select
                value={settings.fontFamily}
                onChange={(e) => setSettings({ ...settings, fontFamily: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Arial">Arial</option>
                <option value="Georgia">Georgia</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Courier New">Courier New</option>
                <option value="Verdana">Verdana</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Text Color
              </label>
              <input
                type="color"
                value={settings.textColor}
                onChange={(e) => setSettings({ ...settings, textColor: e.target.value })}
                className="w-full h-10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Background Color
              </label>
              <input
                type="color"
                value={settings.backgroundColor}
                onChange={(e) => setSettings({ ...settings, backgroundColor: e.target.value })}
                className="w-full h-10 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Resolution
              </label>
              <select
                value={`${settings.width}x${settings.height}`}
                onChange={(e) => {
                  const [width, height] = e.target.value.split("x").map(Number);
                  setSettings({ ...settings, width, height });
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="1280x720">720p (1280x720)</option>
                <option value="1920x1080">1080p (1920x1080)</option>
                <option value="854x480">480p (854x480)</option>
                <option value="640x360">360p (640x360)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Preview and Generate */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">Preview</h2>
          
          <div className="bg-slate-900 rounded-lg p-4 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={settings.width}
              height={settings.height}
              className="max-w-full h-auto border-2 border-slate-700 rounded"
            />
          </div>

          <div className="mt-4 flex gap-3">
            <button
              onClick={() => {
                setIsPlaying(true);
                previewSlide(currentSlideIndex);
              }}
              disabled={isPlaying || isGenerating}
              className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isPlaying ? "Playing..." : "Preview Current Slide"}
            </button>
            
            <button
              onClick={generateVideo}
              disabled={isGenerating || isPlaying}
              className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isGenerating ? `Generating... ${progress.toFixed(0)}%` : "Generate Video"}
            </button>
          </div>

          {isGenerating && (
            <div className="mt-4">
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div
                  className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-3">How to Use</h3>
          <ul className="space-y-2 text-slate-700">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">1.</span>
              <span>Add and edit slides with your text content</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">2.</span>
              <span>Customize animation, colors, fonts, and duration</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">3.</span>
              <span>Preview individual slides to see the animation</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">4.</span>
              <span>Click "Generate Video" to create and download your video</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
