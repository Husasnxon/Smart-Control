'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Check,
  Undo2,
  Trash2,
  Minus,
  Square,
  PenTool,
  Type,
  DoorOpen,
  Cable,
  Grid3X3
} from 'lucide-react';

export type DrawingTool = 'wall' | 'room' | 'door' | 'cable' | 'pen' | 'text';

interface DrawAction {
  tool: DrawingTool;
  color: string;
  lineWidth: number;
  points: { x: number; y: number }[];
  text?: string;
}

interface FloorPlanDrawingModalProps {
  isOpen: boolean;
  existingImageUrl?: string;
  floorTitle?: string;
  onSave: (dataUrl: string, width: number, height: number) => void;
  onClose: () => void;
}

const CANVAS_W = 1600;
const CANVAS_H = 1000;

export const FloorPlanDrawingModal: React.FC<FloorPlanDrawingModalProps> = ({
  isOpen,
  existingImageUrl,
  floorTitle = '1-qavat',
  onSave,
  onClose
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<DrawingTool>('room');
  const [color, setColor] = useState<string>('#0f172a');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [currentAction, setCurrentAction] = useState<DrawAction | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Load existing background image if provided
  useEffect(() => {
    if (!isOpen) return;
    if (existingImageUrl) {
      const img = new Image();
      img.onload = () => {
        bgImageRef.current = img;
      };
      img.src = existingImageUrl;
    } else {
      bgImageRef.current = null;
    }
  }, [isOpen, existingImageUrl]);

  const drawSingleAction = useCallback((ctx: CanvasRenderingContext2D, act: DrawAction) => {
    if (act.points.length === 0) return;
    ctx.save();
    ctx.strokeStyle = act.color;
    ctx.fillStyle = act.color;
    ctx.lineWidth = act.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const p0 = act.points[0];
    const pLast = act.points[act.points.length - 1];

    if (act.tool === 'wall') {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(pLast.x, pLast.y);
      ctx.stroke();
    } else if (act.tool === 'room') {
      const x = Math.min(p0.x, pLast.x);
      const y = Math.min(p0.y, pLast.y);
      const w = Math.abs(pLast.x - p0.x);
      const h = Math.abs(pLast.y - p0.y);
      ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    } else if (act.tool === 'door') {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(pLast.x, pLast.y);
      ctx.stroke();
      const radius = Math.hypot(pLast.x - p0.x, pLast.y - p0.y);
      if (radius > 8) {
        const angle = Math.atan2(pLast.y - p0.y, pLast.x - p0.x);
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, radius, angle, angle + Math.PI / 2);
        ctx.stroke();
      }
    } else if (act.tool === 'cable') {
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < act.points.length; i++) {
        ctx.lineTo(act.points[i].x, act.points[i].y);
      }
      ctx.stroke();
    } else if (act.tool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < act.points.length; i++) {
        ctx.lineTo(act.points[i].x, act.points[i].y);
      }
      ctx.stroke();
    } else if (act.tool === 'text' && act.text) {
      ctx.font = 'bold 26px sans-serif';
      const metrics = ctx.measureText(act.text);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(p0.x - 6, p0.y - 26, metrics.width + 12, 34);
      ctx.fillStyle = act.color;
      ctx.fillText(act.text, p0.x, p0.y);
    }

    ctx.restore();
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (bgImageRef.current) {
      ctx.drawImage(bgImageRef.current, 0, 0, CANVAS_W, CANVAS_H);
    }

    // 2. Blueprint grid
    if (showGrid && !bgImageRef.current) {
      ctx.save();
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      for (let x = 0; x <= CANVAS_W; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }
      for (let y = 0; y <= CANVAS_H; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= CANVAS_W; x += 100) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }
      for (let y = 0; y <= CANVAS_H; y += 100) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Committed actions + active preview
    actions.forEach((act) => drawSingleAction(ctx, act));
    if (currentAction) drawSingleAction(ctx, currentAction);
  }, [actions, currentAction, showGrid, drawSingleAction]);

  useEffect(() => {
    if (isOpen) {
      redrawCanvas();
    }
  }, [isOpen, redrawCanvas]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * CANVAS_W),
      y: Math.round(((e.clientY - rect.top) / rect.height) * CANVAS_H)
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);

    if (tool === 'text') {
      const label = window.prompt("Xona yoki joy nomini kiriting (masalan: Ofis, Ombor, Kirish):");
      if (label && label.trim()) {
        setActions((prev) => [
          ...prev,
          { tool: 'text', color, lineWidth: 2, points: [pt], text: label.trim() }
        ]);
      }
      return;
    }

    setIsDrawing(true);
    setCurrentAction({
      tool,
      color: tool === 'door' ? '#10b981' : tool === 'cable' ? '#0284c7' : color,
      lineWidth: tool === 'wall' || tool === 'room' ? 5 : 3,
      points: [pt]
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentAction) return;
    const pt = getCanvasPoint(e);

    setCurrentAction((prev) => {
      if (!prev) return null;
      if (prev.tool === 'pen' || prev.tool === 'cable') {
        return { ...prev, points: [...prev.points, pt] };
      }
      return { ...prev, points: [prev.points[0], pt] };
    });
  };

  const handlePointerUp = () => {
    if (!isDrawing || !currentAction) return;
    setIsDrawing(false);
    if (currentAction.points.length >= 2) {
      setActions((prev) => [...prev, currentAction]);
    }
    setCurrentAction(null);
  };

  const handleSaveDrawing = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    onSave(dataUrl, CANVAS_W, CANVAS_H);
  };

  const toolsList: { id: DrawingTool; label: string; icon: React.ReactNode }[] = [
    { id: 'room', label: 'Xona', icon: <Square className="w-3.5 h-3.5" /> },
    { id: 'wall', label: 'Devor', icon: <Minus className="w-3.5 h-3.5" /> },
    { id: 'door', label: 'Eshik', icon: <DoorOpen className="w-3.5 h-3.5" /> },
    { id: 'cable', label: "Kabel yo'li", icon: <Cable className="w-3.5 h-3.5" /> },
    { id: 'pen', label: 'Qalam', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'text', label: 'Matn', icon: <Type className="w-3.5 h-3.5" /> }
  ];

  const colorsList = [
    { hex: '#0f172a', label: 'Qora (Devor)' },
    { hex: '#0284c7', label: "Ko'k (Kabel)" },
    { hex: '#dc2626', label: 'Qizil (Muhim)' },
    { hex: '#059669', label: 'Yashil (Kirish)' }
  ];

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/95 backdrop-blur-md flex flex-col">
      {/* Top Toolbar */}
      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              Bino Chizmasini Chizish — {floorTitle}
            </h3>
            <p className="text-[11px] text-slate-400">
              Xona va devorlarni chizing, keyin «Saqlash & Kamera qo&apos;yish» tugmasini bosing
            </p>
          </div>
        </div>

        {/* Drawing Tools */}
        <div className="flex flex-wrap items-center gap-1.5">
          {toolsList.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                tool === t.id
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}

          <div className="h-6 w-px bg-slate-700 mx-1" />

          {/* Colors */}
          <div className="flex items-center gap-1.5 bg-slate-800 px-2 py-1 rounded-xl">
            {colorsList.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                onClick={() => setColor(c.hex)}
                style={{ backgroundColor: c.hex }}
                className={`w-5 h-5 rounded-full border-2 transition ${
                  color === c.hex ? 'border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`p-2 rounded-xl text-xs font-bold transition ${
              showGrid ? 'bg-slate-700 text-sky-400' : 'bg-slate-800 text-slate-400'
            }`}
            title="Katak (setka) ni yoqish/o'chirish"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={actions.length === 0}
            onClick={() => setActions((prev) => prev.slice(0, -1))}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center gap-1"
            title="Oxirgi chiziqni bekor qilish"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Orqaga</span>
          </button>

          <button
            type="button"
            disabled={actions.length === 0}
            onClick={() => {
              if (window.confirm("Chizilgan barcha chiziqlarni tozalaysizmi?")) {
                setActions([]);
              }
            }}
            className="px-2.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 disabled:opacity-40 text-xs font-bold flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Tozalash</span>
          </button>
        </div>

        {/* Save / Cancel */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            <span>Bekor qilish</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDrawing}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
          >
            <Check className="w-4 h-4" />
            <span>Saqlash & Kamera qo&apos;yish</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-950">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="max-w-full max-h-full bg-white rounded-2xl shadow-2xl border-2 border-slate-700 cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
};
