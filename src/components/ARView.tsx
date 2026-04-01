/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import jsQR from 'jsqr';
import { MapData, Node } from '../navigation/MapData';
import { findPath, getNodeById } from '../navigation/Pathfinding';
import { Compass, Navigation, QrCode, Search, Map as MapIcon, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ARViewProps {
  map: MapData;
}

export default function ARView({ map }: ARViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeContainerRef = useRef<HTMLDivElement>(null);
  const [currentNode, setCurrentNode] = useState<Node | null>(null);
  const [destinationNode, setDestinationNode] = useState<Node | null>(null);
  const [path, setPath] = useState<string[] | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [compassHeading, setCompassHeading] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Three.js refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const arrowRef = useRef<THREE.Group | null>(null);

  // Initialize Three.js
  useEffect(() => {
    if (!threeContainerRef.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    threeContainerRef.current.appendChild(renderer.domElement);

    // Add lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(0, 10, 0);
    scene.add(directionalLight);

    // Create Arrow
    const arrowGroup = new THREE.Group();
    const arrowGeometry = new THREE.ConeGeometry(0.5, 1.5, 32);
    const arrowMaterial = new THREE.MeshStandardMaterial({ color: 0x3b82f6 });
    const arrowMesh = new THREE.Mesh(arrowGeometry, arrowMaterial);
    arrowMesh.rotation.x = Math.PI / 2; // Point forward
    arrowGroup.add(arrowMesh);

    // Add a base for the arrow
    const baseGeometry = new THREE.CylinderGeometry(0.2, 0.2, 1, 32);
    const baseMesh = new THREE.Mesh(baseGeometry, arrowMaterial);
    baseMesh.position.z = -0.75;
    baseMesh.rotation.x = Math.PI / 2;
    arrowGroup.add(baseMesh);

    arrowGroup.visible = false;
    scene.add(arrowGroup);

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    arrowRef.current = arrowGroup;

    const animate = () => {
      requestAnimationFrame(animate);
      if (sceneRef.current && cameraRef.current && rendererRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      threeContainerRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError('Camera access denied. Please enable camera permissions.');
        console.error(err);
      }
    };
    startCamera();
  }, []);

  // QR Scanning Loop
  useEffect(() => {
    let animationFrameId: number;
    const scan = () => {
      if (videoRef.current && canvasRef.current && isScanning) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        if (context && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.height = video.videoHeight;
          canvas.width = video.videoWidth;
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code) {
            const foundNode = map.nodes.find(n => n.id === code.data);
            if (foundNode) {
              setCurrentNode(foundNode);
              setIsScanning(false);
              // Vibrate if available
              if (navigator.vibrate) navigator.vibrate(200);
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(scan);
    };
    scan();
    return () => cancelAnimationFrame(animationFrameId);
  }, [isScanning, map.nodes]);

  // Orientation Handling
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      // Use webkitCompassHeading if available (iOS), otherwise use alpha
      let heading = 0;
      if ('webkitCompassHeading' in event) {
        heading = (event as any).webkitCompassHeading;
      } else if (event.alpha !== null) {
        heading = 360 - event.alpha;
      }
      setCompassHeading(heading);

      if (cameraRef.current) {
        // Align camera rotation with device orientation
        // This is a simplified version. For full AR, we'd need more complex mapping.
        const alpha = event.alpha ? THREE.MathUtils.degToRad(event.alpha) : 0;
        const beta = event.beta ? THREE.MathUtils.degToRad(event.beta) : 0;
        const gamma = event.gamma ? THREE.MathUtils.degToRad(event.gamma) : 0;

        // In a real AR app, we'd use a more robust orientation library
        // but for a "free" and "easy" version, we'll just rotate the arrow
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  // Update Path and Arrow
  useEffect(() => {
    if (currentNode && destinationNode) {
      const newPath = findPath(map, currentNode.id, destinationNode.id);
      setPath(newPath);

      if (newPath && newPath.length > 1 && arrowRef.current) {
        const nextNodeId = newPath[1];
        const nextNode = getNodeById(map, nextNodeId);

        if (nextNode) {
          arrowRef.current.visible = true;
          // Calculate direction from current to next node
          const dx = nextNode.x - currentNode.x;
          const dz = nextNode.z - currentNode.z;
          const angle = Math.atan2(dx, dz);

          // Rotate arrow to point to next node
          // We also need to account for the compass heading to align with real world
          const headingRad = THREE.MathUtils.degToRad(compassHeading);
          arrowRef.current.rotation.y = angle + headingRad;
          arrowRef.current.position.set(0, -1, -3); // Place in front of camera
        }
      } else if (arrowRef.current) {
        arrowRef.current.visible = false;
      }
    }
  }, [currentNode, destinationNode, map, compassHeading]);

  const handleRequestPermissions = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        if (permission === 'granted') {
          window.location.reload();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-sans">
      {/* Camera Background */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover"
        autoPlay
        playsInline
        muted
      />

      {/* Three.js Overlay */}
      <div ref={threeContainerRef} className="absolute inset-0 pointer-events-none" />

      {/* Hidden Canvas for QR Scanning */}
      <canvas ref={canvasRef} className="hidden" />

      {/* UI Overlay */}
      <div className="absolute inset-0 flex flex-col pointer-events-none">
        {/* Top Bar */}
        <div className="p-4 flex justify-between items-start pointer-events-auto">
          <div className="bg-black/50 backdrop-blur-md p-3 rounded-2xl border border-white/10 text-white">
            <div className="flex items-center gap-2 mb-1">
              <Navigation className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-medium uppercase tracking-wider opacity-70">Current Location</span>
            </div>
            <div className="text-lg font-semibold">
              {currentNode ? currentNode.name : 'Scan a QR code to start'}
            </div>
          </div>

          <button
            onClick={() => setShowSearch(true)}
            className="bg-white/10 backdrop-blur-md p-4 rounded-full border border-white/20 text-white hover:bg-white/20 transition-all active:scale-95"
          >
            <Search className="w-6 h-6" />
          </button>
        </div>

        {/* Center Guide (Scanning) */}
        <AnimatePresence>
          {isScanning && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex-1 flex items-center justify-center"
            >
              <div className="relative w-64 h-64 border-2 border-white/30 rounded-3xl overflow-hidden">
                <div className="absolute inset-0 border-4 border-blue-500 rounded-3xl animate-pulse" />
                <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 animate-scan" />
                <div className="absolute inset-0 flex items-center justify-center text-white/50">
                  <QrCode className="w-16 h-16" />
                </div>
              </div>
              <div className="absolute bottom-1/4 text-white text-center font-medium bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">
                Align QR code within the frame
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation Info */}
        <div className="mt-auto p-6 flex flex-col gap-4 pointer-events-auto">
          <AnimatePresence>
            {destinationNode && path && (
              <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 50, opacity: 0 }}
                className="bg-white rounded-3xl p-5 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Navigating to</div>
                    <div className="text-xl font-bold text-gray-900">{destinationNode.name}</div>
                  </div>
                  <button
                    onClick={() => {
                      setDestinationNode(null);
                      setPath(null);
                    }}
                    className="p-2 bg-gray-100 rounded-full text-gray-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {path.map((nodeId, idx) => {
                    const node = getNodeById(map, nodeId);
                    return (
                      <div key={nodeId} className="flex items-center gap-2 flex-shrink-0">
                        <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${idx === 0 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                          {node?.name}
                        </div>
                        {idx < path.length - 1 && <div className="w-4 h-px bg-gray-300" />}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3">
            <button
              onClick={() => setIsScanning(!isScanning)}
              className={`flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                isScanning ? 'bg-red-500 text-white' : 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
              }`}
            >
              {isScanning ? <X className="w-5 h-5" /> : <QrCode className="w-5 h-5" />}
              {isScanning ? 'Cancel Scan' : 'Scan Marker'}
            </button>

            <button
              onClick={handleRequestPermissions}
              className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-white"
            >
              <Compass className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Search Modal */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-xl z-50 p-6 flex flex-col"
          >
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold text-white">Where to?</h2>
              <button onClick={() => setShowSearch(false)} className="p-2 text-white/50 hover:text-white">
                <X className="w-8 h-8" />
              </button>
            </div>

            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input
                type="text"
                placeholder="Search destinations..."
                className="w-full bg-white/10 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500 transition-all"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 no-scrollbar">
              {map.nodes.map(node => (
                <button
                  key={node.id}
                  onClick={() => {
                    setDestinationNode(node);
                    setShowSearch(false);
                  }}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-left"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                    <MapIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-bold text-white">{node.name}</div>
                    <div className="text-sm text-white/40">{node.isMarker ? 'Marker Point' : 'Location'}</div>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Toast */}
      {error && (
        <div className="absolute top-4 left-4 right-4 bg-red-500 text-white p-4 rounded-2xl shadow-xl z-[100] flex items-center gap-3">
          <div className="p-2 bg-white/20 rounded-full">
            <X className="w-5 h-5" />
          </div>
          <div className="font-medium">{error}</div>
        </div>
      )}

      <style>{`
        @keyframes scan {
          0% { top: 0; }
          100% { top: 100%; }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
