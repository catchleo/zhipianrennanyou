'use client';

import React from 'react';
import { Character } from '@/types/chat';
import { characters } from '@/data/characters';
import { useChat } from '@/context/ChatContext';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { GlowingEffect } from '@/components/ui/glowing-effect';

const characterAvatars: Record<string, string> = {
  'warm-boy': '👦',
  'cool-guy': '😎',
  'sunshine': '☀️',
  'artsy': '🎸',
};

export const CharacterSelect: React.FC = () => {
  const { selectCharacter } = useChat();

  const handleSelect = (character: Character) => {
    selectCharacter(character);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-rose-50 to-pink-200 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">纸片人男友</h1>
          <p className="text-gray-600">选择一个心动的人，开启你们的专属聊天</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {characters.map((character) => (
            <Card
              key={character.id}
              className="cursor-pointer relative overflow-hidden bg-white/80 backdrop-blur-sm border-0"
              onClick={() => handleSelect(character)}
            >
              <GlowingEffect
                spread={40}
                glow={true}
                disabled={false}
                proximity={64}
                inactiveZone={0.01}
                borderWidth={3}
              />
              <CardContent className="p-6 relative">
                <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-200 to-rose-300 flex items-center justify-center text-3xl shrink-0">
                      {characterAvatars[character.id]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-xl font-semibold text-gray-800 mb-1">
                        {character.name}
                      </h2>
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        {character.tagline}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {character.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="text-xs bg-pink-100 text-pink-700 hover:bg-pink-200"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};