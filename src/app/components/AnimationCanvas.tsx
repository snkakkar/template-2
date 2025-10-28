"use client";

import { useState, useRef, useEffect } from "react";

interface AnimationCanvasProps {
  sectionId: string;
  heading: string;
  content: string;
  onAnimationCodeChange?: (sectionId: string, code: string, hasCustomCode: boolean) => void;
  initialAnimationCode?: string;
  initialHasCustomCode?: boolean;
}

export default function AnimationCanvas({ 
  sectionId, 
  heading, 
  content, 
  onAnimationCodeChange,
  initialAnimationCode = "",
  initialHasCustomCode = false
}: AnimationCanvasProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [customCode, setCustomCode] = useState(initialAnimationCode);
  const [hasCustomCode, setHasCustomCode] = useState(initialHasCustomCode);
  const [isCodeExpanded, setIsCodeExpanded] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleCanvasClick = () => {
    if (!hasCustomCode) {
      setIsEditing(true);
    }
  };

  const handleSaveCode = () => {
    if (customCode.trim()) {
      setHasCustomCode(true);
      setIsEditing(false);
      onAnimationCodeChange?.(sectionId, customCode, true);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setCustomCode("");
  };

  const handleResetCanvas = () => {
    setHasCustomCode(false);
    setCustomCode("");
    setIsEditing(false);
    setIsCodeExpanded(false);
    onAnimationCodeChange?.(sectionId, "", false);
  };

  const getFirstLine = (code: string) => {
    const lines = code.split('\n');
    return lines[0] || '';
  };

  // Handle initial animation code loading
  useEffect(() => {
    if (initialAnimationCode && initialHasCustomCode) {
      setCustomCode(initialAnimationCode);
      setHasCustomCode(true);
    }
  }, [initialAnimationCode, initialHasCustomCode]);

  // Load anime.js dynamically and execute custom code
  useEffect(() => {
    if (hasCustomCode && customCode) {
      // Check if anime.js is already loaded
      if (window.anime) {
        executeAnimationCode();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.1/anime.min.js';
      script.onload = () => {
        console.log('anime.js loaded successfully');
        executeAnimationCode();
      };
      script.onerror = () => {
        console.error('Failed to load anime.js');
        alert('Failed to load anime.js library. Please check your internet connection.');
      };
      document.head.appendChild(script);

      return () => {
        if (document.head.contains(script)) {
          document.head.removeChild(script);
        }
      };
    }
  }, [hasCustomCode, customCode]);

  const executeAnimationCode = () => {
    try {
      const canvas = canvasRef.current;
      if (!canvas) {
        console.error('Canvas element not found');
        return;
      }

      // Clear previous content
      canvas.innerHTML = '';
      
      // Create a container for the custom code
      const container = document.createElement('div');
      container.style.width = '100%';
      container.style.minHeight = '120px';
      container.style.position = 'relative';
      container.style.display = 'flex';
      container.style.alignItems = 'center';
      container.style.justifyContent = 'center';
      container.style.backgroundColor = '#f8f9fa';
      container.style.padding = '20px';
      container.style.boxSizing = 'border-box';
      canvas.appendChild(container);

      console.log('Executing animation code...');
      console.log('anime object available:', !!window.anime);
      console.log('container element:', container);

      // Execute the custom code with anime available and section content
      const executeCode = new Function('anime', 'container', 'content', 'heading', customCode);
      executeCode(window.anime, container, content, heading);
      
      // Resize canvas to fit content after animation
      const resizeCanvas = () => {
        const containerHeight = container.scrollHeight;
        canvas.style.height = `${Math.max(containerHeight, 120)}px`;
      };
      
      // Initial resize
      setTimeout(resizeCanvas, 100);
      
      // Set up resize observer for dynamic content changes
      const resizeObserver = new ResizeObserver(() => {
        resizeCanvas();
      });
      resizeObserver.observe(container);
      
      // Clean up observer when component unmounts or code changes
      return () => {
        resizeObserver.disconnect();
      };
      
      console.log('Animation code executed successfully');
    } catch (error) {
      console.error('Error executing custom animation code:', error);
      alert(`Error executing animation code: ${error.message}\n\nPlease check your syntax and try again.`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Canvas Header */}
      <div className="flex justify-between items-center">
        <h4 className="text-lg font-medium text-gray-900">Animation Canvas</h4>
        {hasCustomCode && (
          <button
            onClick={handleResetCanvas}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors text-sm"
          >
            Reset Canvas
          </button>
        )}
      </div>

      {/* Animation Canvas - Clickable Rectangle */}
      <div className="relative">
        <div
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`w-full bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden cursor-pointer transition-all duration-200 ${
            !hasCustomCode ? 'hover:border-gray-400 hover:bg-gray-50' : 'cursor-default'
          }`}
          style={{ minHeight: '120px', height: 'auto' }}
        >
          {!hasCustomCode && !isEditing && (
            <div className="flex items-center justify-center text-gray-500 py-8">
              <div className="text-center">
                <div className="text-4xl mb-2">🎨</div>
                <p className="text-lg font-medium">Click to Add Animation</p>
                <p className="text-sm">Paste your HTML/JS code with anime.js</p>
              </div>
            </div>
          )}
        </div>

        {/* Edit Mode Overlay */}
        {isEditing && (
          <div className="absolute inset-0 bg-white bg-opacity-95 rounded-lg p-6 z-10">
            <div className="h-full flex flex-col">
              <h5 className="text-lg font-semibold mb-4 text-gray-900">Paste Your Animation Code</h5>
              <p className="text-sm text-gray-900 mb-4">
                Use anime.js library for animations. The <code className="bg-gray-100 px-1 rounded text-gray-900">anime</code> object, <code className="bg-gray-100 px-1 rounded text-gray-900">container</code> element, <code className="bg-gray-100 px-1 rounded text-gray-900">content</code> (section text), and <code className="bg-gray-100 px-1 rounded text-gray-900">heading</code> are available.
              </p>
              <textarea
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder={`// Dynamic content example - uses actual section data:
const title = document.createElement('h2');
title.textContent = heading;
title.style.fontSize = '24px';
title.style.fontWeight = 'bold';
title.style.color = '#1f2937';
title.style.textAlign = 'center';
title.style.marginBottom = '20px';
title.style.opacity = '0';
container.appendChild(title);

// Extract tech stack from content
const techMatch = content.match(/Tech stack: ([^\\n]+)/);
if (techMatch) {
  const techStack = techMatch[1].split(',').map(tech => tech.trim());
  const techContainer = document.createElement('div');
  techContainer.style.display = 'flex';
  techContainer.style.gap = '10px';
  techContainer.style.justifyContent = 'center';
  techContainer.style.flexWrap = 'wrap';
  container.appendChild(techContainer);
  
  techStack.forEach((tech, index) => {
    const badge = document.createElement('div');
    badge.textContent = tech;
    badge.style.padding = '8px 16px';
    badge.style.backgroundColor = '#3B82F6';
    badge.style.color = 'white';
    badge.style.borderRadius = '20px';
    badge.style.fontSize = '14px';
    badge.style.opacity = '0';
    techContainer.appendChild(badge);
    
    anime({
      targets: badge,
      opacity: [0, 1],
      scale: [0.8, 1],
      duration: 600,
      delay: index * 200,
      easing: 'easeOutBack'
    });
  });
}

// Animate title
anime({
  targets: title,
  opacity: [0, 1],
  translateY: [-20, 0],
  duration: 800,
  easing: 'easeOutBack'
});`}
                className="flex-1 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm text-gray-900"
              />
              <div className="mt-4 flex justify-end space-x-3">
                <button
                  onClick={handleCancelEdit}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-900"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveCode}
                  disabled={!customCode.trim()}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  Save & Render
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Code Preview */}
      {hasCustomCode && (
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <h5 className="text-sm font-medium text-gray-900">Animation Code:</h5>
            <button
              onClick={() => setIsCodeExpanded(!isCodeExpanded)}
              className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition-colors"
            >
              {isCodeExpanded ? 'Collapse' : 'Expand'}
            </button>
          </div>
          <pre className="text-xs text-gray-900 whitespace-pre-wrap overflow-x-auto bg-white p-3 rounded border">
            {isCodeExpanded ? customCode : getFirstLine(customCode) + (customCode.split('\n').length > 1 ? '...' : '')}
          </pre>
        </div>
      )}
    </div>
  );
}
