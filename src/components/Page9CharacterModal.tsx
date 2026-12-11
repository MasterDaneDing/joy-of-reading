import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Pencil, X } from 'lucide-react';
import { extractFeatheredFullCharacter } from '../utils/headSegmenter';
import { DrawingCanvas } from './DrawingCanvas';

interface Page9CharacterModalProps {
  initialDataUrl?: string | null;
  onCancel: () => void;
  onComplete: (dataUrl: string) => void;
}

export const Page9CharacterModal: React.FC<Page9CharacterModalProps> = ({
  initialDataUrl,
  onCancel,
  onComplete,
}) => {
  const [tab, setTab] = useState<'draw' | 'upload'>('draw');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(
    initialDataUrl || null
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsProcessing(true);

    try {
      const reader = new FileReader();
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });

      const feathered = await extractFeatheredFullCharacter(rawDataUrl);
      setUploadedPreview(feathered);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not process image.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#fff9ee] rounded-3xl storybook-border storybook-shadow p-4 sm:p-6 max-w-2xl w-full relative my-auto">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className="absolute top-3 right-3 w-10 h-10 rounded-full storybook-border bg-white hover:bg-[#fee2e2] flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl sm:text-3xl font-bold text-[#2e231d] text-center mb-3 pr-10">
          Introduce Your New Character!
        </h2>

        {/* Mode Tabs */}
        <div className="flex justify-center gap-3 mb-4">
          <button
            type="button"
            onClick={() => setTab('draw')}
            className={`storybook-btn px-5 py-2 rounded-2xl font-bold text-lg flex items-center gap-2 ${
              tab === 'draw'
                ? 'bg-[#fbbf24] text-[#2e231d]'
                : 'bg-white text-[#5c493e]'
            }`}
          >
            <Pencil className="w-5 h-5" />
            Draw Entire Character
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`storybook-btn px-5 py-2 rounded-2xl font-bold text-lg flex items-center gap-2 ${
              tab === 'upload'
                ? 'bg-[#38bdf8] text-[#2e231d]'
                : 'bg-white text-[#5c493e]'
            }`}
          >
            <ImagePlus className="w-5 h-5" />
            Upload Character
          </button>
        </div>

        {tab === 'draw' ? (
          <DrawingCanvas
            mode="character"
            initialDataUrl={initialDataUrl || undefined}
            exportLabel="Use My Character!"
            onExport={(dataUrl) => onComplete(dataUrl)}
            onCancel={onCancel}
          />
        ) : (
          <div className="flex flex-col items-center gap-4 py-2">
            <p className="text-base sm:text-lg text-[#5c493e] text-center">
              Upload a photo or drawing — we&apos;ll automatically feather out the
              background!
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelected}
              className="hidden"
            />

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="storybook-btn bg-[#fbbf24] hover:bg-[#f59e0b] text-[#2e231d] font-bold px-7 py-3 rounded-2xl text-xl flex items-center gap-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Feathering background...
                </>
              ) : (
                <>
                  <ImagePlus className="w-5 h-5" />
                  Choose Photo / Drawing
                </>
              )}
            </button>

            {errorMsg && (
              <p className="text-sm font-bold text-[#dc2626]">{errorMsg}</p>
            )}

            {uploadedPreview && (
              <div className="flex flex-col items-center gap-3 w-full">
                <div
                  className="w-64 h-64 rounded-3xl storybook-border flex items-center justify-center p-3 overflow-hidden"
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg, #f3ede0 25%, transparent 25%), linear-gradient(-45deg, #f3ede0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f3ede0 75%), linear-gradient(-45deg, transparent 75%, #f3ede0 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <img
                    src={uploadedPreview}
                    alt="Uploaded character preview"
                    className="max-w-full max-h-full object-contain drop-shadow"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onComplete(uploadedPreview)}
                  className="storybook-btn bg-[#16a34a] hover:bg-[#15803d] text-white font-bold px-8 py-3 rounded-2xl text-xl flex items-center gap-2"
                >
                  <Check className="w-5 h-5" />
                  Use This Character!
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
