import React from 'react';
import { Shape } from '../types';
import { FullscreenEnterIcon, FullscreenExitIcon } from './Icons';

interface ControlsProps {
    shape: Shape;
    onShapeChange: (shape: Shape) => void;
    color: string;
    onColorChange: (color: string) => void;
    isFullscreen: boolean;
    onFullScreenToggle: () => void;
}

const Controls: React.FC<ControlsProps> = ({
    shape,
    onShapeChange,
    color,
    onColorChange,
    isFullscreen,
    onFullScreenToggle,
}) => {
    return (
        <div className="cyber-panel absolute top-4 left-4 z-10 bg-black/60 backdrop-blur-sm text-cyan-200 p-4 w-64 border border-cyan-400/50 shadow-[0_0_20px_rgba(0,255,255,0.4)]">
            <h2 className="text-xl font-bold mb-4 text-cyan-300 text-glow-cyan uppercase tracking-widest">Interface</h2>

            <div className="mb-4">
                <label className="block text-xs font-bold mb-2 uppercase tracking-wider">Hologram</label>
                <select
                    value={shape}
                    onChange={(e) => onShapeChange(e.target.value as Shape)}
                    className="w-full bg-black/80 border border-cyan-600/50 rounded-none py-2 px-3 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 appearance-none"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%2300ffff' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                        backgroundPosition: 'right 0.5rem center',
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '1.5em 1.5em',
                    }}
                >
                    {Object.values(Shape).map((s) => (
                        <option key={s} value={s} className="bg-gray-900">
                            {s}
                        </option>
                    ))}
                </select>
            </div>

            <div className="mb-4">
                <label className="block text-xs font-bold mb-2 uppercase tracking-wider">Particle Hue</label>
                <div className="relative">
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => onColorChange(e.target.value)}
                        className="w-full h-10 p-0 bg-transparent border border-cyan-600/50 rounded-none cursor-pointer appearance-none"
                    />
                </div>
            </div>

            <div>
                <button
                    onClick={onFullScreenToggle}
                    className="w-full flex items-center justify-center bg-black/80 hover:bg-cyan-900/70 border border-cyan-600/50 rounded-none py-2 px-3 focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all duration-300 uppercase tracking-wider text-sm"
                >
                    {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
                    <span className="ml-2">{isFullscreen ? 'System Normal' : 'Engage Fullscreen'}</span>
                </button>
            </div>
        </div>
    );
};

export default Controls;