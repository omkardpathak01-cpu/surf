"use client";

import { useState } from "react";
import VideoGenerator from "@/components/VideoGenerator";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Text to Video Generator
          </h1>
          <p className="text-slate-600 text-lg max-w-2xl mx-auto">
            Transform your text into stunning animated videos with customizable styles, animations, and effects
          </p>
        </header>
        
        <VideoGenerator />
      </div>
    </main>
  );
}
