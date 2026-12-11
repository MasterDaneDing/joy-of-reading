import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { CharacterStudio } from './components/CharacterStudio';
import { StorybookView } from './components/StorybookView';
import { Character } from './types';

export function App() {
  const [playerCharacter, setPlayerCharacter] = useState<Character | null>(null);
  const [studentClass, setStudentClass] = useState<string>('');

  if (!playerCharacter) {
    return (
      <div className="min-h-screen bg-[#fff9ee] flex flex-col">
        <div className="bg-[#fbbf24] border-b-[3px] border-[#2e231d] px-4 py-3 flex items-center justify-center gap-2">
          <BookOpen className="w-7 h-7 text-[#2e231d]" />
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2e231d] text-center">
            The Joy of Reading — Make Yourself First!
          </h1>
        </div>
        <div className="flex-1">
          <CharacterStudio
            mode="onboarding"
            defaultName=""
            requireNameAndClass
            studentClass={studentClass}
            onClassChange={setStudentClass}
            onComplete={(char) => setPlayerCharacter(char)}
          />
        </div>
      </div>
    );
  }

  return (
    <StorybookView
      initialPlayer={playerCharacter}
      studentClass={studentClass || '4A'}
      onRestart={() => {
        setPlayerCharacter(null);
        setStudentClass('');
      }}
    />
  );
}

export default App;
