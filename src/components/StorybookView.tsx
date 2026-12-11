import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CloudUpload,
  Loader2,
  RotateCcw,
  Smile,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  actorDisplayName,
  generateStoryScene,
  getActorSprite,
  getGenreLabel,
} from '../data/storyData';
import {
  Character,
  GeneratedStoryPage,
  PlacedCharacter,
  StoryActor,
  StoryGenre,
} from '../types';
import { saveStoryPdfToGoogleDrive } from '../utils/pdfStoryExporter';
import { CharacterStudio } from './CharacterStudio';
import { InteractiveCharacter } from './InteractiveCharacter';
import { InteractiveSpriteActor } from './InteractiveSpriteActor';
import { Page9CharacterModal } from './Page9CharacterModal';
import { StoryWheel } from './StoryWheel';

interface StorybookViewProps {
  initialPlayer: Character;
  studentClass: string;
  onRestart: () => void;
}

const CJK_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/g;

export const StorybookView: React.FC<StorybookViewProps> = ({
  initialPlayer,
  studentClass,
  onRestart,
}) => {
  const [playerName, setPlayerName] = useState(
    initialPlayer.name === 'Me' ? '' : initialPlayer.name
  );
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [companion, setCompanion] = useState<StoryActor | null>(null);
  const [lastLoveTarget, setLastLoveTarget] = useState<StoryActor | null>(null);

  // Store generated pages 1..7 keyed by pageNumber
  const [pages, setPages] = useState<Record<number, GeneratedStoryPage>>(() => ({
    1: {
      pageNumber: 1,
      text: '',
      sceneActors: [],
      playerCharacter: initialPlayer,
      playerPlacement: {
        charId: initialPlayer.id,
        x: 0.5,
        y: 0.65,
        scale: 1.05,
        flipX: false,
        zIndex: 2,
      },
    },
  }));

  // Page 8 state
  const [page8Player, setPage8Player] = useState<Character>(initialPlayer);
  const [page8Placement, setPage8Placement] = useState<PlacedCharacter>({
    charId: initialPlayer.id,
    x: 0.36,
    y: 0.68,
    scale: 1.0,
    flipX: false,
    zIndex: 2,
  });
  const [page8FavGenre, setPage8FavGenre] = useState<StoryGenre | null>(null);

  // Page 9 state (draw entire character or upload with feathered background!)
  const [newCharImageUrl, setNewCharImageUrl] = useState<string | null>(null);
  const [newCharPos, setNewCharPos] = useState({
    x: 0.5,
    y: 0.54,
    scale: 1.05,
    flipX: false,
  });
  const [showPage9Creator, setShowPage9Creator] = useState(false);
  const [newCharName, setNewCharName] = useState('');
  const [newCharPronoun, setNewCharPronoun] = useState<'He' | 'She'>('She');
  const [newCharGenre, setNewCharGenre] = useState<StoryGenre | null>(null);

  // Modals
  const [showWheelModal, setShowWheelModal] = useState(false);
  const [editingTarget, setEditingTarget] = useState<'player' | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [page8CompanionPos, setPage8CompanionPos] = useState({
    x: 0.66,
    y: 0.6,
    scale: 1,
    flipX: false,
  });

  // Google Drive PDF save state
  const [driveSaveStatus, setDriveSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [driveSaveMessage, setDriveSaveMessage] = useState('');

  const stageRef = useRef<HTMLDivElement | null>(null);

  const currentPage = pages[currentPageNum];

  const getLatestPlayerCharacter = (): Character => {
    if (currentPageNum === 8) return page8Player;
    if (pages[currentPageNum]) return pages[currentPageNum].playerCharacter;
    return initialPlayer;
  };

  const handleOpenNextPage = () => {
    setSelectedStageId(null);
    if (currentPageNum >= 1 && currentPageNum <= 6) {
      // If next page was already generated and user went back, let them either re-spin or go forward;
      // spinning the wheel is the core mechanic, so show the wheel if not generated yet (or always spin for Pages 2-7!)
      if (pages[currentPageNum + 1]) {
        setCurrentPageNum(currentPageNum + 1);
      } else {
        setShowWheelModal(true);
      }
    } else if (currentPageNum === 7) {
      setPage8Player(pages[7]?.playerCharacter || initialPlayer);
      setCurrentPageNum(8);
    } else if (currentPageNum === 8) {
      setCurrentPageNum(9);
      if (!newCharImageUrl) {
        setShowPage9Creator(true);
      }
    }
  };

  const handleWheelResultForPage = (genre: StoryGenre) => {
    const nextNum = currentPageNum + 1;
    const prevPlayer = pages[currentPageNum]?.playerCharacter || initialPlayer;
    const effectiveName = playerName.trim() || 'Reader';

    const usedLocationIds = Object.values(pages)
      .map((p) => p.location?.id)
      .filter((id): id is string => Boolean(id));
    const usedActorIds = [
      ...(companion ? [companion.id] : []),
      ...Object.values(pages).flatMap((p) =>
        p.sceneActors.map((sa) => sa.actor.id)
      ),
    ];
    const visitedGenres = Object.values(pages)
      .map((p) => p.genre)
      .filter((g): g is StoryGenre => Boolean(g));

    const generated = generateStoryScene(
      nextNum,
      genre,
      effectiveName,
      nextNum === 2 ? null : companion,
      {
        usedLocationIds,
        usedActorIds,
        visitedGenres,
        previousLoveTarget: lastLoveTarget,
      }
    );

    if (generated.loveTarget) {
      setLastLoveTarget(generated.loveTarget);
    }

    let activeCompanion = companion;
    if (nextNum === 2 && generated.newCompanion) {
      activeCompanion = generated.newCompanion;
      setCompanion(generated.newCompanion);
    }

    const nextPage: GeneratedStoryPage = {
      pageNumber: nextNum,
      genre,
      location: generated.location,
      text: generated.text,
      sceneActors: generated.sceneActors,
      playerCharacter: prevPlayer,
      playerPlacement: {
        charId: prevPlayer.id,
        x: 0.18,
        y: 0.65,
        scale: 0.92,
        flipX: false,
        zIndex: 3,
      },
      companionPlacement: activeCompanion
        ? {
            charId: activeCompanion.id,
            x: generated.sceneActors.length > 0 ? 0.48 : 0.72,
            y: 0.56,
            scale: 0.92,
            flipX: false,
            zIndex: 2,
          }
        : undefined,
    };

    // Stash companion emotion in sceneActors if needed? We'll render companion directly with emotion!
    // Let's store companionEmotion on the page by adding it to sceneActors or a map:
    setCompanionEmotions((prev) => ({
      ...prev,
      [nextNum]: generated.companionEmotion,
    }));

    setPages((prev) => ({
      ...prev,
      [nextNum]: nextPage,
    }));
    setShowWheelModal(false);
    setCurrentPageNum(nextNum);
  };

  const [companionEmotions, setCompanionEmotions] = useState<Record<number, any>>({});

  const handleCharacterEdited = (updated: Character) => {
    // Update current page's player character (so each page can have its own expression!)
    if (currentPageNum === 8) {
      setPage8Player(updated);
    } else {
      setPages((prev) => {
        const existing = prev[currentPageNum];
        if (!existing) return prev;
        return {
          ...prev,
          [currentPageNum]: {
            ...existing,
            playerCharacter: updated,
          },
        };
      });
    }
    setEditingTarget(null);
  };

  const updateCurrentPlayerPlacement = (patch: Partial<PlacedCharacter>) => {
    if (currentPageNum === 8) {
      setPage8Placement((prev) => ({ ...prev, ...patch }));
      return;
    }
    setPages((prev) => {
      const existing = prev[currentPageNum];
      if (!existing) return prev;
      return {
        ...prev,
        [currentPageNum]: {
          ...existing,
          playerPlacement: { ...existing.playerPlacement, ...patch },
        },
      };
    });
  };

  const renderPageText = () => {
    if (currentPageNum === 1) {
      return (
        <div className="text-xl sm:text-2xl leading-relaxed text-[#2e231d] flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
          <span>Hi! My name is</span>
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value.replace(CJK_REGEX, ''))}
            placeholder="type your English name"
            maxLength={24}
            className="inline-block w-48 sm:w-56 px-3 py-1 rounded-xl bg-white storybook-border text-center font-bold text-[#0284c7] focus:outline-none focus:ring-4 focus:ring-[#fbbf24]"
          />
          <span>and I want to tell you about the joy of reading!</span>
        </div>
      );
    }

    if (currentPageNum >= 2 && currentPageNum <= 7 && currentPage) {
      return (
        <p className="text-xl sm:text-2xl leading-relaxed text-[#2e231d] text-center">
          {currentPage.text}
        </p>
      );
    }

    if (currentPageNum === 8) {
      return (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-xl sm:text-2xl leading-relaxed text-[#2e231d]">
            After thinking about it, I decided that I love{' '}
            <span className="inline-block px-3 py-0.5 rounded-xl bg-[#fbbf24] storybook-border font-bold">
              {page8FavGenre ? getGenreLabel(page8FavGenre) : '______'}
            </span>{' '}
            stories the most! What about you?
          </p>
          <p className="text-xl sm:text-2xl font-bold text-[#e84a3a]">
            Can I introduce a new character to you?
          </p>
          <div className="mt-1">
            <StoryWheel
              compact
              selectedGenre={page8FavGenre}
              onResult={(g) => setPage8FavGenre(g)}
            />
          </div>
        </div>
      );
    }

    if (currentPageNum === 9) {
      return (
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="text-xl sm:text-2xl leading-relaxed text-[#2e231d] flex flex-wrap items-center justify-center gap-2">
            <span>It's</span>
            <input
              type="text"
              value={newCharName}
              onChange={(e) => setNewCharName(e.target.value)}
              placeholder="character's name"
              maxLength={24}
              className="inline-block w-48 sm:w-56 px-3 py-1 rounded-xl bg-white storybook-border text-center font-bold text-[#7c3aed] focus:outline-none focus:ring-4 focus:ring-[#fbbf24]"
            />
            <span>.</span>
            <div className="inline-flex rounded-xl overflow-hidden storybook-border bg-white">
              {(['He', 'She'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setNewCharPronoun(p)}
                  className={`px-3 py-1 font-bold text-lg cursor-pointer transition-colors ${
                    newCharPronoun === p
                      ? 'bg-[#fbbf24] text-[#2e231d]'
                      : 'bg-white text-[#5c493e]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <span>is my character. {newCharPronoun} is from a</span>
            <span className="inline-block px-3 py-0.5 rounded-xl bg-[#fde68a] storybook-border font-bold">
              {newCharGenre ? getGenreLabel(newCharGenre) : '______'}
            </span>
            <span>story. What do you think?</span>
          </div>

          <StoryWheel
            compact
            selectedGenre={newCharGenre}
            onResult={(g) => setNewCharGenre(g)}
          />

          <div className="mt-2 px-6 py-2 rounded-full bg-[#16a34a] text-white storybook-border storybook-shadow-sm text-2xl font-bold tracking-wide">
            ★ THE END ★
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-[#fff9ee] flex flex-col">
      {/* Top Navigation & Expression Toolbar */}
      <header className="px-3 sm:px-6 py-2.5 bg-[#fff2d6] border-b-[3px] border-[#2e231d] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-[#e84a3a]" />
          <span className="text-lg sm:text-xl font-bold text-[#2e231d]">
            The Joy of Reading
          </span>
          <span className="ml-1 px-3 py-0.5 rounded-full bg-[#fbbf24] storybook-border text-sm sm:text-base font-bold">
            Page {currentPageNum} / 9
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-white storybook-border text-sm font-bold text-[#2e231d]">
            {studentClass}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {currentPageNum > 1 && (
            <button
              type="button"
              onClick={() => {
                setSelectedStageId(null);
                setCurrentPageNum((p) => Math.max(1, p - 1));
              }}
              className="storybook-btn bg-white hover:bg-[#fef3c7] text-[#2e231d] px-3.5 py-1.5 rounded-xl font-bold text-base flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}

          {currentPageNum <= 8 ? (
            <button
              type="button"
              onClick={() => setEditingTarget('player')}
              className="storybook-btn bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#2e231d] px-3.5 py-1.5 rounded-xl font-bold text-base flex items-center gap-1.5"
            >
              <Smile className="w-4 h-4" />
              Edit / Draw / Photo Face
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowPage9Creator(true)}
              className="storybook-btn bg-[#c084fc] hover:bg-[#a855f7] text-[#2e231d] px-3.5 py-1.5 rounded-xl font-bold text-base flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              {newCharImageUrl ? 'Redraw / Upload Character' : 'Draw / Upload Character'}
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="storybook-btn bg-white hover:bg-[#fee2e2] text-[#2e231d] px-3 py-1.5 rounded-xl font-bold text-base flex items-center gap-1"
            title="Start Over"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>
      </header>

      {/* Main Storybook Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-4 flex flex-col gap-4">
        {/* Stage */}
        <div
          ref={stageRef}
          onClick={() => setSelectedStageId(null)}
          className={`relative w-full rounded-3xl storybook-border storybook-shadow overflow-hidden ${
            currentPageNum === 1 || currentPageNum === 8 || currentPageNum === 9
              ? 'bg-gradient-to-b from-[#fffdf7] to-[#fef3c7]'
              : 'bg-[#1e1b18]'
          }`}
          style={{ aspectRatio: '16 / 9', minHeight: '280px' }}
        >
          {/* Background Image (Pages 2-7 only; Page 1 has no background!) */}
          {currentPageNum >= 2 && currentPageNum <= 7 && currentPage?.location && (
            <>
              <img
                src={currentPage.location.src}
                alt={currentPage.location.name}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
              />
              <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-white/90 storybook-border text-sm font-bold text-[#2e231d]">
                📍 {currentPage.location.name}
              </div>
              {currentPage.genre && (
                <div className="absolute top-3 right-3 z-10 px-3 py-1 rounded-full bg-[#fbbf24] storybook-border text-sm font-bold text-[#2e231d]">
                  {getGenreLabel(currentPage.genre)}
                </div>
              )}
            </>
          )}

          {/* Player Character ("You") on Pages 1-8 */}
          {currentPageNum <= 8 && (
            <InteractiveCharacter
              character={getLatestPlayerCharacter()}
              placed={
                currentPageNum === 8
                  ? page8Placement
                  : currentPage?.playerPlacement || pages[1].playerPlacement
              }
              isSelected={selectedStageId === 'player'}
              stageRef={stageRef}
              onSelect={() => setSelectedStageId('player')}
              onChange={updateCurrentPlayerPlacement}
              onEdit={() => setEditingTarget('player')}
            />
          )}

          {/* Companion Character from Page 2 (Pages 2-8) */}
          {currentPageNum >= 2 && currentPageNum <= 8 && companion && (
            <InteractiveSpriteActor
              src={getActorSprite(
                companion,
                currentPageNum === 8
                  ? 'neutral'
                  : companionEmotions[currentPageNum] || 'neutral'
              )}
              label={actorDisplayName(companion)}
              x={
                currentPageNum === 8
                  ? page8CompanionPos.x
                  : currentPage?.companionPlacement?.x ?? 0.72
              }
              y={
                currentPageNum === 8
                  ? page8CompanionPos.y
                  : currentPage?.companionPlacement?.y ?? 0.62
              }
              scale={
                currentPageNum === 8
                  ? page8CompanionPos.scale
                  : currentPage?.companionPlacement?.scale ?? 0.92
              }
              flipX={
                currentPageNum === 8
                  ? page8CompanionPos.flipX
                  : currentPage?.companionPlacement?.flipX ?? false
              }
              zIndex={2}
              isSelected={selectedStageId === 'companion'}
              stageRef={stageRef}
              onSelect={() => setSelectedStageId('companion')}
              onChange={(patch) => {
                if (currentPageNum === 8) {
                  setPage8CompanionPos((prev) => ({ ...prev, ...patch }));
                  return;
                }
                setPages((prev) => {
                  const existing = prev[currentPageNum];
                  if (!existing?.companionPlacement) return prev;
                  return {
                    ...prev,
                    [currentPageNum]: {
                      ...existing,
                      companionPlacement: {
                        ...existing.companionPlacement,
                        ...patch,
                      },
                    },
                  };
                });
              }}
            />
          )}

          {/* Extra Scene Actors (Bad guy, Love interest, Detective, Dead food, etc.) */}
          {currentPageNum >= 2 &&
            currentPageNum <= 7 &&
            currentPage?.sceneActors.map((item, idx) => (
              <InteractiveSpriteActor
                key={`${item.actor.id}-${idx}`}
                src={getActorSprite(item.actor, item.emotion)}
                label={actorDisplayName(item.actor)}
                x={item.x}
                y={Math.max(0.25, item.y - 0.05)}
                scale={item.scale}
                flipX={item.flipX ?? false}
                zIndex={2}
                animate={item.actor.category !== 'dead'}
                isSelected={selectedStageId === `actor-${idx}`}
                stageRef={stageRef}
                onSelect={() => setSelectedStageId(`actor-${idx}`)}
                onChange={(patch) => {
                  setPages((prev) => {
                    const existing = prev[currentPageNum];
                    if (!existing) return prev;
                    const nextActors = existing.sceneActors.map((sa, i) =>
                      i === idx
                        ? {
                            ...sa,
                            ...(patch.x !== undefined ? { x: patch.x } : {}),
                            ...(patch.y !== undefined ? { y: patch.y + 0.05 } : {}),
                            ...(patch.scale !== undefined ? { scale: patch.scale } : {}),
                            ...(patch.flipX !== undefined ? { flipX: patch.flipX } : {}),
                          }
                        : sa
                    );
                    return {
                      ...prev,
                      [currentPageNum]: {
                        ...existing,
                        sceneActors: nextActors,
                      },
                    };
                  });
                }}
              />
            ))}

          {/* Page 9 New Character (Drawn or Uploaded with Feathered Background) */}
          {currentPageNum === 9 && (
            <>
              {newCharImageUrl ? (
                <InteractiveSpriteActor
                  src={newCharImageUrl}
                  label={newCharName.trim() || 'My Character'}
                  x={newCharPos.x}
                  y={newCharPos.y}
                  scale={newCharPos.scale}
                  flipX={newCharPos.flipX}
                  zIndex={3}
                  isSelected={selectedStageId === 'newChar'}
                  stageRef={stageRef}
                  onSelect={() => setSelectedStageId('newChar')}
                  onChange={(patch) =>
                    setNewCharPos((prev) => ({ ...prev, ...patch }))
                  }
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => setShowPage9Creator(true)}
                    className="storybook-btn bg-[#fbbf24] hover:bg-[#f59e0b] text-[#2e231d] px-7 py-4 rounded-2xl text-2xl font-bold flex items-center gap-2"
                  >
                    <Sparkles className="w-6 h-6" />
                    Draw or Upload Your Character!
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Story Text Card + Big Next Page Button */}
        <div className="bg-[#fff2d6] rounded-3xl storybook-border storybook-shadow p-4 sm:p-6 flex flex-col items-center gap-4">
          {renderPageText()}

          {currentPageNum <= 8 ? (
            <button
              type="button"
              onClick={handleOpenNextPage}
              className="storybook-btn bg-[#16a34a] hover:bg-[#15803d] text-white font-bold px-10 py-3.5 rounded-2xl text-2xl sm:text-3xl flex items-center gap-2"
            >
              <span>Next Page!</span>
              <ArrowRight className="w-7 h-7" />
            </button>
          ) : (
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={driveSaveStatus === 'saving' || driveSaveStatus === 'saved'}
                  onClick={async () => {
                    setDriveSaveStatus('saving');
                    setDriveSaveMessage('');
                    try {
                      const msg = await saveStoryPdfToGoogleDrive({
                        playerName,
                        studentClass,
                        pages,
                        companion,
                        companionEmotions,
                        page8Player,
                        page8Placement,
                        page8FavGenre,
                        newCharImageUrl,
                        newCharPos,
                        newCharName,
                        newCharPronoun,
                        newCharGenre,
                      });
                      setDriveSaveStatus('saved');
                      setDriveSaveMessage(msg || 'Your story PDF has been saved to Google Drive!');
                    } catch (err) {
                      setDriveSaveStatus('error');
                      setDriveSaveMessage(
                        err instanceof Error ? err.message : 'Could not save to Google Drive.'
                      );
                    }
                  }}
                  className={`storybook-btn font-bold px-8 py-3.5 rounded-2xl text-xl flex items-center gap-2 ${
                    driveSaveStatus === 'saved'
                      ? 'bg-[#16a34a] text-white'
                      : 'bg-[#fbbf24] hover:bg-[#f59e0b] text-[#2e231d]'
                  }`}
                >
                  {driveSaveStatus === 'saving' ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Saving PDF to Drive...
                    </>
                  ) : driveSaveStatus === 'saved' ? (
                    <>
                      <CheckCircle2 className="w-6 h-6" />
                      Saved to Google Drive!
                    </>
                  ) : (
                    <>
                      <CloudUpload className="w-6 h-6" />
                      Save Story to Google Drive (PDF)
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onRestart}
                  className="storybook-btn bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold px-8 py-3.5 rounded-2xl text-xl flex items-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  Play Again!
                </button>
              </div>

              {driveSaveMessage && (
                <p
                  className={`text-base font-bold px-4 py-1.5 rounded-xl storybook-border ${
                    driveSaveStatus === 'error'
                      ? 'bg-[#fee2e2] text-[#b91c1c]'
                      : 'bg-[#dcfce7] text-[#15803d]'
                  }`}
                >
                  {driveSaveMessage}
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Magic Story Wheel Modal (Pages 1 -> 2..7) */}
      {showWheelModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fff9ee] rounded-3xl storybook-border storybook-shadow p-6 max-w-lg w-full relative">
            <StoryWheel
              title="Where will the story go?"
              subtitle="Spin the magic wheel for the next page!"
              onResult={handleWheelResultForPage}
              actionLabel={`Go to Page ${currentPageNum + 1}`}
            />
          </div>
        </div>
      )}

      {/* Character Face / Body Studio Modal (Edit face on Pages 1-8) */}
      {editingTarget && (
        <CharacterStudio
          mode="modal"
          initialCharacter={getLatestPlayerCharacter()}
          defaultName={playerName || 'Me'}
          onCancel={() => setEditingTarget(null)}
          onComplete={handleCharacterEdited}
        />
      )}

      {/* Page 9 Draw Entire Character or Upload with Feathered Background */}
      {showPage9Creator && (
        <Page9CharacterModal
          initialDataUrl={newCharImageUrl}
          onCancel={() => setShowPage9Creator(false)}
          onComplete={(dataUrl) => {
            setNewCharImageUrl(dataUrl);
            setShowPage9Creator(false);
          }}
        />
      )}
    </div>
  );
};
