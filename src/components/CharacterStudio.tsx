import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Pencil,
  RotateCcw,
  RotateCw,
  Shirt,
  Smile,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ALL_BODIES, THEMED_BODIES, WARDROBE_BODIES } from '../data/storyData';
import { BodyAsset, Character, FaceBuildState, FaceMode } from '../types';
import { recolorBodyToDataUrl } from '../utils/facePainter';
import { extractFeatheredHead, warmUpHeadSegmenter } from '../utils/headSegmenter';
import { BuildFacePanel, createDefaultFaceBuild } from './BuildFacePanel';
import { DrawingCanvas } from './DrawingCanvas';

interface CharacterStudioProps {
  mode: 'onboarding' | 'modal';
  initialCharacter?: Character | null;
  defaultName?: string;
  requireNameAndClass?: boolean;
  studentClass?: string;
  onClassChange?: (cls: string) => void;
  onCancel?: () => void;
  onComplete: (character: Character) => void;
}

const CJK_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/g;
const CLASS_OPTIONS = ['4A', '4B', '4C', '4D', '4E'] as const;

export const CharacterStudio: React.FC<CharacterStudioProps> = ({
  mode,
  initialCharacter,
  defaultName = 'Me',
  requireNameAndClass = false,
  studentClass = '',
  onClassChange,
  onCancel,
  onComplete,
}) => {
  const [faceMode, setFaceMode] = useState<FaceMode>(
    initialCharacter?.faceMode || 'build'
  );
  const [name, setName] = useState(initialCharacter?.name || defaultName);
  const [chineseWarning, setChineseWarning] = useState(false);

  // Build-a-Face state
  const [faceBuild, setFaceBuild] = useState<FaceBuildState>(
    initialCharacter?.faceBuild || createDefaultFaceBuild()
  );
  const [builtHeadDataUrl, setBuiltHeadDataUrl] = useState<string | null>(
    initialCharacter?.faceMode === 'build' ? initialCharacter.headDataUrl : null
  );

  // Draw-a-Face state
  const [drawnHeadDataUrl, setDrawnHeadDataUrl] = useState<string | null>(
    initialCharacter?.faceMode === 'draw' ? initialCharacter.headDataUrl : null
  );
  const [showDrawPad, setShowDrawPad] = useState(false);

  // Photo/Selfie state
  const [photoHeadDataUrl, setPhotoHeadDataUrl] = useState<string | null>(
    initialCharacter?.faceMode === 'photo' ? initialCharacter.headDataUrl : null
  );
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Body & Neck Fit state
  const [bodyCategory, setBodyCategory] = useState<'themed' | 'wardrobe'>(() => {
    if (initialCharacter) {
      const found = ALL_BODIES.find((b) => b.id === initialCharacter.bodyId);
      return found?.category || 'themed';
    }
    return 'themed';
  });
  const [selectedBody, setSelectedBody] = useState<BodyAsset>(() => {
    if (initialCharacter) {
      return (
        ALL_BODIES.find((b) => b.id === initialCharacter.bodyId) || ALL_BODIES[0]
      );
    }
    return ALL_BODIES[0];
  });
  const [recoloredBodyUrl, setRecoloredBodyUrl] = useState<string | undefined>(
    initialCharacter?.recoloredBodyDataUrl
  );

  const [headOffsetX, setHeadOffsetX] = useState(
    initialCharacter?.headOffsetX ?? 0
  );
  const [headOffsetY, setHeadOffsetY] = useState(
    initialCharacter?.headOffsetY ?? 0
  );
  const [headScale, setHeadScale] = useState(initialCharacter?.headScale ?? 1.0);
  const [headTilt, setHeadTilt] = useState(initialCharacter?.headTilt ?? 0);
  const [bodyScale, setBodyScale] = useState(initialCharacter?.bodyScale ?? 1.0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const selfieFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    warmUpHeadSegmenter();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Automatically tint wardrobe body skin when using Build-a-Face skin color
  useEffect(() => {
    let alive = true;
    if (selectedBody.category === 'wardrobe' && faceMode === 'build') {
      void recolorBodyToDataUrl(selectedBody.src, faceBuild.skin).then((url) => {
        if (alive) setRecoloredBodyUrl(url);
      });
    } else {
      setRecoloredBodyUrl(undefined);
    }
    return () => {
      alive = false;
    };
  }, [selectedBody, faceBuild.skin, faceMode]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startLiveCamera = async () => {
    setCameraError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Live camera not available. Try Take Selfie or Upload Photo!');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError('Camera permission was blocked. Try Upload Photo instead!');
    }
  };

  const processPhotoDataUrl = async (rawDataUrl: string) => {
    setIsProcessingPhoto(true);
    setPhotoStatus('Cutting out your face cleanly...');
    try {
      const res = await extractFeatheredHead(rawDataUrl);
      setPhotoHeadDataUrl(res.dataUrl);
      setPhotoStatus(
        res.detectedFace
          ? 'Face cutout ready! Adjust head size or tilt on the right.'
          : 'Cutout ready! Nudge or zoom on the right to fit nicely.'
      );
    } catch (err) {
      console.error(err);
      setPhotoStatus('Could not process that photo. Please try another.');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const snapFromLiveCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d')!;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    await processPhotoDataUrl(dataUrl);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        stopCamera();
        await processPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const activeHeadDataUrl =
    faceMode === 'build'
      ? builtHeadDataUrl
      : faceMode === 'draw'
      ? drawnHeadDataUrl
      : photoHeadDataUrl;

  const handleBuiltHead = useCallback((url: string | null) => {
    setBuiltHeadDataUrl(url);
  }, []);

  const handleFinish = () => {
    if (!activeHeadDataUrl) return;
    stopCamera();
    const finalName = name.trim() || defaultName;
    onComplete({
      id: initialCharacter?.id || `char-${Date.now()}`,
      name: finalName,
      faceMode,
      headDataUrl: activeHeadDataUrl,
      faceBuild: faceMode === 'build' ? faceBuild : undefined,
      drawnFaceDataUrl:
        faceMode === 'draw' ? drawnHeadDataUrl ?? undefined : undefined,
      photoHeadDataUrl:
        faceMode === 'photo' ? photoHeadDataUrl ?? undefined : undefined,
      skinColor: faceMode === 'build' ? faceBuild.skin : undefined,
      bodyId: selectedBody.id,
      bodySrc: selectedBody.src,
      recoloredBodyDataUrl: recoloredBodyUrl,
      headOffsetX,
      headOffsetY,
      headScale,
      headTilt,
      bodyScale,
      neckX: selectedBody.neckX,
      neckY: selectedBody.neckY,
      baseHeadScale: selectedBody.headScale,
    });
  };

  const displayedBodies =
    bodyCategory === 'themed' ? THEMED_BODIES : WARDROBE_BODIES;

  const bodyPreviewSrc = recoloredBodyUrl || selectedBody.src;

  const container = (
    <div className="w-full max-w-6xl mx-auto rounded-[28px] border-[4px] border-[#2e231d] bg-[#fff9ee] shadow-[0_8px_0_#2e231d] overflow-hidden flex flex-col max-h-[94vh]">
      {/* Studio Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#fbbf24] border-b-[3px] border-[#2e231d] shrink-0">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2e231d] text-outline-white-sm leading-tight">
            {initialCharacter
              ? 'Edit Character'
              : mode === 'onboarding'
              ? 'Make Yourself!'
              : 'Add One More Character!'}
          </h2>
          <p className="font-ui text-xs sm:text-sm font-semibold text-[#2e231d]/80">
            Build facial features, draw your face, or take a selfie — then pick an outfit
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onCancel();
            }}
            aria-label="Close character studio"
            className="w-11 h-11 rounded-2xl border-[3px] border-[#2e231d] bg-white hover:bg-[#fee2e2] flex items-center justify-center text-[#2e231d] shrink-0 cursor-pointer"
          >
            <X className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}
      </div>

      {/* Main Scrollable Studio Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 8 columns: Face Creator + Body Wardrobe */}
          <div className="xl:col-span-8 space-y-6">
            {/* Section 1: Face Creation Mode Tabs */}
            <section className="rounded-3xl border-[3px] border-[#2e231d] bg-white p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold text-[#2e231d]">
                  1. Make Your Face
                </h3>
                <div
                  className="flex flex-wrap gap-1.5 p-1 bg-[#fff2d6] rounded-2xl border-2 border-[#2e231d]"
                  role="tablist"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={faceMode === 'build'}
                    onClick={() => {
                      stopCamera();
                      setFaceMode('build');
                    }}
                    className={`px-3.5 py-2 rounded-xl font-ui font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      faceMode === 'build'
                        ? 'bg-[#e84a3a] text-white'
                        : 'text-[#2e231d] hover:bg-white/70'
                    }`}
                  >
                    <Smile className="w-4 h-4" />
                    <span>Select Features</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={faceMode === 'draw'}
                    onClick={() => {
                      stopCamera();
                      setFaceMode('draw');
                      if (!drawnHeadDataUrl) setShowDrawPad(true);
                    }}
                    className={`px-3.5 py-2 rounded-xl font-ui font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      faceMode === 'draw'
                        ? 'bg-[#e84a3a] text-white'
                        : 'text-[#2e231d] hover:bg-white/70'
                    }`}
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Draw Face</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={faceMode === 'photo'}
                    onClick={() => setFaceMode('photo')}
                    className={`px-3.5 py-2 rounded-xl font-ui font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      faceMode === 'photo'
                        ? 'bg-[#e84a3a] text-white'
                        : 'text-[#2e231d] hover:bg-white/70'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take a Selfie</span>
                  </button>
                </div>
              </div>

              {faceMode === 'build' && (
                <BuildFacePanel
                  value={faceBuild}
                  onChange={setFaceBuild}
                  onRenderedHead={handleBuiltHead}
                />
              )}

              {faceMode === 'draw' && (
                <div>
                  {showDrawPad || !drawnHeadDataUrl ? (
                    <DrawingCanvas
                      initialDataUrl={drawnHeadDataUrl || undefined}
                      exportLabel="Use This Drawn Face"
                      onCancel={
                        drawnHeadDataUrl ? () => setShowDrawPad(false) : undefined
                      }
                      onExport={(url) => {
                        setDrawnHeadDataUrl(url);
                        setShowDrawPad(false);
                      }}
                    />
                  ) : (
                    <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl border-2 border-[#2e231d] bg-[#fff9ee]">
                      <img
                        src={drawnHeadDataUrl}
                        alt="Your drawn face"
                        className="w-36 h-36 object-contain rounded-2xl border-2 border-[#2e231d] bg-white p-2"
                      />
                      <div className="space-y-2 text-center sm:text-left">
                        <p className="text-lg font-bold text-[#2e231d]">
                          Drawn face is ready!
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowDrawPad(true)}
                          className="storybook-btn px-5 rounded-2xl bg-[#fbbf24] text-base font-bold text-[#2e231d] inline-flex items-center gap-2"
                        >
                          <Pencil className="w-4 h-4" />
                          <span>Edit Drawing</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {faceMode === 'photo' && (
                <div className="space-y-3">
                  {cameraActive ? (
                    <div className="rounded-3xl border-[3px] border-[#2e231d] bg-black overflow-hidden relative aspect-[4/3] max-h-[340px] mx-auto">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className="w-full h-full object-cover scale-x-[-1]"
                      />
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-40 h-52 rounded-full border-4 border-dashed border-[#fbbf24] shadow-[0_0_0_999px_rgba(0,0,0,0.3)]" />
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={snapFromLiveCamera}
                          className="storybook-btn px-6 rounded-2xl bg-[#e84a3a] text-white text-base font-bold flex items-center gap-2"
                        >
                          <Camera className="w-5 h-5" />
                          <span>Snap Photo!</span>
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="storybook-btn px-4 rounded-2xl bg-white text-[#2e231d] text-base font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={startLiveCamera}
                        className="storybook-btn px-4 py-3 rounded-2xl bg-[#bae6fd] text-[#2e231d] text-base font-bold flex flex-col items-center justify-center gap-1"
                      >
                        <Camera className="w-6 h-6" />
                        <span>Live Camera</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => selfieFileRef.current?.click()}
                        className="storybook-btn px-4 py-3 rounded-2xl bg-[#fbbf24] text-[#2e231d] text-base font-bold flex flex-col items-center justify-center gap-1"
                      >
                        <Camera className="w-6 h-6" />
                        <span>Device Selfie</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => galleryFileRef.current?.click()}
                        className="storybook-btn px-4 py-3 rounded-2xl bg-[#bbf7d0] text-[#2e231d] text-base font-bold flex flex-col items-center justify-center gap-1"
                      >
                        <ImagePlus className="w-6 h-6" />
                        <span>Upload Photo</span>
                      </button>
                    </div>
                  )}

                  <input
                    ref={selfieFileRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <input
                    ref={galleryFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {cameraError && (
                    <p className="font-ui text-sm font-bold text-[#dc2626] bg-[#fee2e2] border-2 border-[#2e231d] rounded-xl px-3 py-2">
                      {cameraError}
                    </p>
                  )}

                  {photoStatus && (
                    <p className="font-ui text-sm font-semibold text-[#2e231d] bg-[#fff2d6] border-2 border-[#2e231d] rounded-xl px-3 py-2 flex items-center gap-2">
                      {isProcessingPhoto && (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      )}
                      <span>{photoStatus}</span>
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Section 2: Body & Clothes Picker */}
            <section className="rounded-3xl border-[3px] border-[#2e231d] bg-white p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-bold text-[#2e231d] flex items-center gap-2">
                  <Shirt className="w-5 h-5" />
                  <span>2. Pick Body & Clothes</span>
                </h3>
                <div className="flex gap-1.5 p-1 bg-[#fff2d6] rounded-xl border-2 border-[#2e231d] font-ui">
                  <button
                    type="button"
                    onClick={() => setBodyCategory('themed')}
                    className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer ${
                      bodyCategory === 'themed'
                        ? 'bg-[#2e231d] text-white'
                        : 'text-[#2e231d]'
                    }`}
                  >
                    Special Outfits (8)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBodyCategory('wardrobe')}
                    className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer ${
                      bodyCategory === 'wardrobe'
                        ? 'bg-[#2e231d] text-white'
                        : 'text-[#2e231d]'
                    }`}
                  >
                    Wardrobe (77)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-[260px] overflow-y-auto p-1 custom-scrollbar">
                {displayedBodies.map((body) => {
                  const active = selectedBody.id === body.id;
                  return (
                    <button
                      key={body.id}
                      type="button"
                      onClick={() => setSelectedBody(body)}
                      className={`rounded-2xl border-[2.5px] p-2 flex flex-col items-center gap-1.5 cursor-pointer transition-transform active:scale-95 ${
                        active
                          ? 'border-[#e84a3a] bg-[#fff2d6] ring-3 ring-[#fbbf24]'
                          : 'border-[#2e231d]/30 bg-[#fffaf0] hover:border-[#2e231d]'
                      }`}
                    >
                      <div className="w-full h-24 flex items-center justify-center">
                        <img
                          src={body.src}
                          alt={body.name}
                          loading="lazy"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <span className="font-ui text-[11px] font-bold text-[#2e231d] text-center leading-tight line-clamp-2">
                        {body.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right 4 columns: Live Preview, Name, Neck Fit */}
          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-3xl border-[3px] border-[#2e231d] bg-gradient-to-b from-[#e0f2fe] to-[#dcfce7] p-5 flex flex-col items-center justify-center min-h-[300px] relative">
              {isProcessingPhoto && (
                <div className="absolute inset-0 z-20 bg-[#fff9ee]/90 rounded-[21px] flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-10 h-10 text-[#e84a3a] animate-spin" />
                  <span className="font-bold text-base text-[#2e231d]">
                    Cutting out face...
                  </span>
                </div>
              )}

              <div className="relative w-[200px] h-[250px]">
                <img
                  src={bodyPreviewSrc}
                  alt={selectedBody.name}
                  style={{
                    transform: `scale(${bodyScale})`,
                    transformOrigin: 'center center',
                  }}
                  className="w-full h-full object-contain drop-shadow-[0_4px_2px_rgba(46,35,29,0.2)]"
                />
                {activeHeadDataUrl ? (
                  <div
                    style={{
                      left: `calc(${(0.5 + (selectedBody.neckX - 0.5) * bodyScale) * 100}% + ${headOffsetX}px)`,
                      top: `calc(${(0.5 + (selectedBody.neckY - 0.5) * bodyScale) * 100}% + ${headOffsetY}px)`,
                      width: `${200 * 0.56 * selectedBody.headScale * headScale}px`,
                      transform: `translate(-50%, -84%) rotate(${headTilt}deg)`,
                    }}
                    className="absolute pointer-events-none"
                  >
                    <img
                      src={activeHeadDataUrl}
                      alt="Character face preview"
                      className="w-full h-auto object-contain drop-shadow-[0_3px_2px_rgba(46,35,29,0.28)]"
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      left: `${(0.5 + (selectedBody.neckX - 0.5) * bodyScale) * 100}%`,
                      top: `${(0.5 + (selectedBody.neckY - 0.5) * bodyScale) * 100}%`,
                      transform: 'translate(-50%, -84%)',
                    }}
                    className="absolute w-24 h-24 rounded-full border-[3px] border-dashed border-[#2e231d]/60 bg-white/80 flex items-center justify-center text-center p-2 font-ui text-xs font-bold text-[#2e231d]"
                  >
                    Add your face on the left
                  </div>
                )}
              </div>
            </div>

            {/* Name Input & Class Selector */}
            <div className="rounded-2xl border-[3px] border-[#2e231d] bg-white p-3.5 space-y-2.5">
              <div>
                <label className="block font-ui text-xs font-bold text-[#2e231d]/80 mb-1">
                  {requireNameAndClass ? 'Your English Name (Required)' : 'Character Name'}
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (CJK_REGEX.test(raw)) {
                      setChineseWarning(true);
                      setName(raw.replace(CJK_REGEX, ''));
                    } else {
                      setChineseWarning(false);
                      setName(raw);
                    }
                  }}
                  placeholder="Type your English name..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl border-[2.5px] border-[#2e231d] bg-[#fff9ee] text-lg font-bold text-[#2e231d] focus:outline-none focus:ring-3 focus:ring-[#fbbf24]"
                />
                {chineseWarning && (
                  <p className="mt-1 text-xs font-bold text-[#dc2626] font-ui">
                    Please use English letters only (no Chinese characters).
                  </p>
                )}
              </div>

              {requireNameAndClass && onClassChange && (
                <div>
                  <label className="block font-ui text-xs font-bold text-[#2e231d]/80 mb-1">
                    Your Class (Required)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {CLASS_OPTIONS.map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => onClassChange(cls)}
                        className={`min-h-[40px] rounded-xl border-[2.5px] border-[#2e231d] font-bold text-base cursor-pointer transition-colors ${
                          studentClass === cls
                            ? 'bg-[#fbbf24] text-[#2e231d] shadow-[0_2px_0_#2e231d]'
                            : 'bg-[#fff9ee] text-[#5c493e] hover:bg-[#fef3c7]'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Adjust Body & Head Fit */}
            <div className="rounded-2xl border-[3px] border-[#2e231d] bg-[#fff2d6] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-ui text-xs font-bold text-[#2e231d]">
                  Body &amp; Head Fit
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHeadOffsetX(0);
                    setHeadOffsetY(0);
                    setHeadScale(1);
                    setHeadTilt(0);
                    setBodyScale(1);
                  }}
                  className="font-ui text-xs font-bold text-[#e84a3a] hover:underline cursor-pointer"
                >
                  Reset Fit
                </button>
              </div>

              {/* Body Size Slider + Buttons */}
              <div className="rounded-xl border-2 border-[#2e231d]/25 bg-white/75 p-2.5 space-y-1.5 font-ui">
                <div className="flex items-center justify-between text-xs font-bold text-[#2e231d]">
                  <span>Body Size</span>
                  <span className="tabular-nums">{Math.round(bodyScale * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBodyScale((s) => Math.max(0.6, +(s - 0.08).toFixed(2)))
                    }
                    aria-label="Smaller body"
                    className="storybook-btn min-h-[34px] px-2.5 rounded-lg bg-white text-xs font-bold flex items-center justify-center"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.02}
                    value={bodyScale}
                    onChange={(e) => setBodyScale(parseFloat(e.target.value))}
                    aria-label="Body size"
                    className="flex-1 accent-[#e84a3a] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setBodyScale((s) => Math.min(1.5, +(s + 0.08).toFixed(2)))
                    }
                    aria-label="Bigger body"
                    className="storybook-btn min-h-[34px] px-2.5 rounded-lg bg-white text-xs font-bold flex items-center justify-center"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 font-ui">
                <button
                  type="button"
                  onClick={() =>
                    setHeadScale((s) => Math.max(0.55, +(s - 0.08).toFixed(2)))
                  }
                  className="storybook-btn min-h-[40px] rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <ZoomOut className="w-4 h-4" /> Smaller
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHeadScale((s) => Math.min(1.65, +(s + 0.08).toFixed(2)))
                  }
                  className="storybook-btn min-h-[40px] rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <ZoomIn className="w-4 h-4" /> Bigger
                </button>
                <button
                  type="button"
                  onClick={() => setHeadTilt((t) => Math.max(-25, t - 5))}
                  className="storybook-btn min-h-[40px] rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-4 h-4" /> Tilt Left
                </button>
                <button
                  type="button"
                  onClick={() => setHeadTilt((t) => Math.min(25, t + 5))}
                  className="storybook-btn min-h-[40px] rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-4 h-4" /> Tilt Right
                </button>
              </div>
              <div className="flex items-center justify-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setHeadOffsetX((x) => x - 5)}
                  aria-label="Nudge left"
                  className="storybook-btn min-h-[40px] w-11 rounded-xl bg-white flex items-center justify-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeadOffsetY((y) => y - 5)}
                  aria-label="Nudge up"
                  className="storybook-btn min-h-[40px] w-11 rounded-xl bg-white flex items-center justify-center"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeadOffsetY((y) => y + 5)}
                  aria-label="Nudge down"
                  className="storybook-btn min-h-[40px] w-11 rounded-xl bg-white flex items-center justify-center"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeadOffsetX((x) => x + 5)}
                  aria-label="Nudge right"
                  className="storybook-btn min-h-[40px] w-11 rounded-xl bg-white flex items-center justify-center"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer CTA */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#fff2d6] border-t-[3px] border-[#2e231d] shrink-0">
        {onCancel ? (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onCancel();
            }}
            className="storybook-btn px-5 rounded-2xl bg-white text-base font-bold text-[#2e231d]"
          >
            Cancel
          </button>
        ) : (
          <span className="font-ui text-xs sm:text-sm font-semibold text-[#2e231d]/75">
            {!activeHeadDataUrl
              ? 'Finish your face first to continue.'
              : requireNameAndClass && (!name.trim() || !studentClass)
              ? 'Please write your English name and pick your class (4A–4E).'
              : 'Looking great! Ready to enter Page 1.'}
          </span>
        )}
        <button
          type="button"
          disabled={
            !activeHeadDataUrl ||
            isProcessingPhoto ||
            (requireNameAndClass && (!name.trim() || !studentClass))
          }
          onClick={handleFinish}
          className="storybook-btn px-7 rounded-2xl bg-[#e84a3a] text-white text-outline-dark-sm text-lg sm:text-xl font-bold flex items-center gap-2 whitespace-nowrap"
        >
          {mode === 'onboarding' ? (
            <>
              <Sparkles className="w-5 h-5" />
              <span>Start My Story!</span>
            </>
          ) : (
            <>
              <Check className="w-5 h-5 stroke-[3]" />
              <span>{initialCharacter ? 'Save Character' : 'Put on Page!'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#2e231d]/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {container}
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#fff9ee] flex items-center justify-center p-3 sm:p-6">
      {container}
    </div>
  );
};
