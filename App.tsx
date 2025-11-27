import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Shape } from './types';
import { getShapePoints, FireworksSystem } from './utils/models';
import Controls from './components/Controls';

// Declare MediaPipe globals
declare const Hands: any;
declare const Camera: any;
declare const drawConnectors: any;
declare const drawLandmarks: any;

const PARTICLE_COUNT = 20000;
const HAND_CLOSE_THRESHOLD = 0.05;
const HAND_OPEN_THRESHOLD = 0.2;

const App: React.FC = () => {
    const mountRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const particlesRef = useRef<THREE.Points | null>(null);
    const animationFrameId = useRef<number | null>(null);
    const handClenchRef = useRef<number>(0);
    const fireworksSystemRef = useRef<FireworksSystem | null>(null);

    const [isInitialized, setIsInitialized] = useState(false);
    const [shape, setShape] = useState<Shape>(Shape.Heart);
    const [color, setColor] = useState('#ff00ff');
    const [isFullscreen, setIsFullscreen] = useState(false);

    const onResults = useCallback((results: any) => {
        if (results.multiHandLandmarks && results.multiHandLandmarks[0]) {
            const landmarks = results.multiHandLandmarks[0];
            const thumbTip = landmarks[4];
            const indexTip = landmarks[8];
            const distance = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y, thumbTip.z - indexTip.z);
            
            const clench = 1 - Math.min(1, Math.max(0, (distance - HAND_CLOSE_THRESHOLD) / (HAND_OPEN_THRESHOLD - HAND_CLOSE_THRESHOLD)));
            handClenchRef.current = clench;
        } else {
            handClenchRef.current = 0; // Default to open hand if no hand is detected
        }

        const canvasEl = canvasRef.current;
        const videoEl = videoRef.current;
        const canvasCtx = canvasEl?.getContext('2d');

        if (canvasCtx && canvasEl && videoEl) {
            canvasEl.width = videoEl.videoWidth;
            canvasEl.height = videoEl.videoHeight;
            
            canvasCtx.save();
            canvasCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);

            if (results.multiHandLandmarks) {
                for (const landmarks of results.multiHandLandmarks) {
                    drawConnectors(canvasCtx, landmarks, Hands.HAND_CONNECTIONS, {
                        color: '#00ffff',
                        lineWidth: 2
                    });
                    drawLandmarks(canvasCtx, landmarks, {
                        color: '#00ffff',
                        radius: 4
                    });
                }
            }
            canvasCtx.restore();
        }
    }, []);

    useEffect(() => {
        if (typeof Hands === 'undefined' || typeof Camera === 'undefined' || !videoRef.current) {
            return;
        }

        const hands = new Hands({
            locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });
        hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
        });
        hands.onResults(onResults);

        const camera = new Camera(videoRef.current, {
            onFrame: async () => {
                if(videoRef.current) {
                    await hands.send({ image: videoRef.current });
                }
            },
            width: 1280,
            height: 720,
        });
        camera.start();

        setIsInitialized(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onResults]);

    const updateParticleTargets = useCallback((newShape: Shape) => {
        if (!particlesRef.current || newShape === Shape.Fireworks) return;

        const geometry = particlesRef.current.geometry as THREE.BufferGeometry;
        const targetPositions = geometry.attributes.targetPosition.array as Float32Array;

        // Store current TARGET positions as old targets for smooth transition
        geometry.setAttribute('oldTargetPosition', new THREE.Float32BufferAttribute(targetPositions.slice(), 3));
        
        const newTargetPoints = getShapePoints(newShape, PARTICLE_COUNT);
        
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            targetPositions[i * 3] = newTargetPoints[i * 3];
            targetPositions[i * 3 + 1] = newTargetPoints[i * 3 + 1];
            targetPositions[i * 3 + 2] = newTargetPoints[i * 3 + 2];
        }

        geometry.attributes.targetPosition.needsUpdate = true;
        geometry.userData.transitionProgress = 0;
    }, []);

    const handleShapeChange = (newShape: Shape) => {
        setShape(prevShape => {
            if (prevShape === newShape) return prevShape;
            
            if (newShape === Shape.Fireworks) {
                if (particlesRef.current) particlesRef.current.visible = false;
                fireworksSystemRef.current = new FireworksSystem(sceneRef.current!, color);
            } else {
                if (fireworksSystemRef.current) {
                    fireworksSystemRef.current.dispose();
                    fireworksSystemRef.current = null;
                }
                if (particlesRef.current) {
                    particlesRef.current.visible = true;
                    updateParticleTargets(newShape);
                }
            }
            return newShape;
        });
    };

    useEffect(() => {
        const currentMount = mountRef.current;
        if (!currentMount) return;

        const scene = new THREE.Scene();
        sceneRef.current = scene;
        const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
        camera.position.z = 15;
        cameraRef.current = camera;
        
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        currentMount.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        const points = getShapePoints(shape, PARTICLE_COUNT);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        geometry.setAttribute('targetPosition', new THREE.Float32BufferAttribute(points.slice(), 3));
        geometry.setAttribute('random', new THREE.Float32BufferAttribute(Array.from({ length: PARTICLE_COUNT * 3 }, () => (Math.random() - 0.5) * 20), 3));
        geometry.userData.transitionProgress = 1; // Start fully transitioned

        const textureLoader = new THREE.TextureLoader();
        const particleTexture = textureLoader.load('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0Ij48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSIxMiIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==');
        
        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.15,
            map: particleTexture,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true,
        });

        const particles = new THREE.Points(geometry, material);
        particlesRef.current = particles;
        scene.add(particles);

        const animate = () => {
            animationFrameId.current = requestAnimationFrame(animate);

            if (shape === Shape.Fireworks) {
                if (fireworksSystemRef.current) {
                    fireworksSystemRef.current.update(handClenchRef.current);
                }
            } else if (particlesRef.current) {
                const p = particlesRef.current;
                p.rotation.y += 0.001;
                const geom = p.geometry as THREE.BufferGeometry;
                const positions = geom.attributes.position.array as Float32Array;
                const targets = geom.attributes.targetPosition.array as Float32Array;
                const randoms = geom.attributes.random.array as Float32Array;
                
                const oldTargets = geom.attributes.oldTargetPosition?.array as Float32Array;
                if (geom.userData.transitionProgress < 1) {
                    geom.userData.transitionProgress += 0.02;
                }
                const progress = Math.min(1.0, geom.userData.transitionProgress);

                const clench = handClenchRef.current;
                const scaleFactor = 1.0 + (1 - clench) * 0.5;
                const diffusionFactor = (1 - clench) * 2.0;
                const convergenceSpeed = 0.05 + clench * 0.05;

                for (let i = 0; i < PARTICLE_COUNT; i++) {
                    const i3 = i * 3;
                    
                    let baseTargetX, baseTargetY, baseTargetZ;

                    if (oldTargets && progress < 1) {
                        const ease = 0.5 * (1 - Math.cos(progress * Math.PI));
                        baseTargetX = THREE.MathUtils.lerp(oldTargets[i3], targets[i3], ease);
                        baseTargetY = THREE.MathUtils.lerp(oldTargets[i3+1], targets[i3+1], ease);
                        baseTargetZ = THREE.MathUtils.lerp(oldTargets[i3+2], targets[i3+2], ease);
                    } else {
                        baseTargetX = targets[i3];
                        baseTargetY = targets[i3 + 1];
                        baseTargetZ = targets[i3 + 2];
                    }

                    const finalTargetX = baseTargetX * scaleFactor + randoms[i3] * diffusionFactor;
                    const finalTargetY = baseTargetY * scaleFactor + randoms[i3 + 1] * diffusionFactor;
                    const finalTargetZ = baseTargetZ * scaleFactor + randoms[i3 + 2] * diffusionFactor;

                    positions[i3] += (finalTargetX - positions[i3]) * convergenceSpeed;
                    positions[i3 + 1] += (finalTargetY - positions[i3 + 1]) * convergenceSpeed;
                    positions[i3 + 2] += (finalTargetZ - positions[i3 + 2]) * convergenceSpeed;
                }
                geom.attributes.position.needsUpdate = true;
            }

            renderer.render(scene, camera);
        };
        animate();

        const handleResize = () => {
            if (mountRef.current && rendererRef.current && cameraRef.current) {
                const w = mountRef.current.clientWidth;
                const h = mountRef.current.clientHeight;
                rendererRef.current.setSize(w, h);
                cameraRef.current.aspect = w / h;
                cameraRef.current.updateProjectionMatrix();
            }
        };
        window.addEventListener('resize', handleResize);

        return () => {
            if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
            window.removeEventListener('resize', handleResize);
            if (currentMount && renderer.domElement.parentNode === currentMount) {
                currentMount.removeChild(renderer.domElement);
            }
            renderer.dispose();
            if (videoRef.current?.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (particlesRef.current) {
            (particlesRef.current.material as THREE.PointsMaterial).color.set(color);
        }
        if (fireworksSystemRef.current) {
            fireworksSystemRef.current.updateColor(color);
        }
    }, [color]);
    
    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => setIsFullscreen(true));
        } else {
            document.exitFullscreen().then(() => setIsFullscreen(false));
        }
    };
    
    useEffect(() => {
        const onFullScreenChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', onFullScreenChange);
        return () => document.removeEventListener('fullscreenchange', onFullScreenChange);
    }, []);

    return (
        <div className="w-screen h-screen relative">
            {!isInitialized && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black bg-opacity-80 text-white">
                    <div className="text-center">
                        <svg className="animate-spin h-10 w-10 text-cyan-400 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="text-glow-cyan text-lg">Initializing Holo-Interface...</p>
                        <p className="text-sm text-gray-400 uppercase tracking-widest">{'>> Granting Camera Access Required_'}</p>
                    </div>
                </div>
            )}
            <div ref={mountRef} className="w-full h-full" />
            <video
                ref={videoRef}
                className="absolute top-4 right-4 w-64 rounded-none shadow-lg transform scale-x-[-1] border-2 border-cyan-400/70 shadow-[0_0_15px_rgba(0,255,255,0.5)] z-10"
                autoPlay
                playsInline
            />
            <canvas
                ref={canvasRef}
                className="absolute top-4 right-4 w-64 rounded-none transform scale-x-[-1] z-10 pointer-events-none"
            />
            <Controls
                shape={shape}
                onShapeChange={handleShapeChange}
                color={color}
                onColorChange={setColor}
                isFullscreen={isFullscreen}
                onFullScreenToggle={toggleFullScreen}
            />
        </div>
    );
};

export default App;