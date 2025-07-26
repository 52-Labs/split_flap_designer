import React, { useState } from 'react';
import { useBuilder } from '../../context/BuilderContext';
import { CHARACTER_SETS } from '../../constants';
import { CharacterSetType } from '../../types';

export function CharacterSetSelector() {
  const { state, updateConfig } = useBuilder();
  const [selectedType, setSelectedType] = useState<CharacterSetType>(() => {
    // Determine current type based on character set
    const currentSet = state.config.characterSet;
    const matchingSet = CHARACTER_SETS.find(set => set.value === currentSet);
    return matchingSet?.type || 'CUSTOM';
  });
  const [customChars, setCustomChars] = useState(
    selectedType === 'CUSTOM' ? state.config.characterSet : ''
  );

  const handleTypeChange = (type: CharacterSetType) => {
    setSelectedType(type);
    const selectedSet = CHARACTER_SETS.find(set => set.type === type);
    if (selectedSet) {
      updateConfig({ characterSet: selectedSet.value });
    }
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCustomChars(value);
    if (selectedType === 'CUSTOM') {
      updateConfig({ characterSet: value });
    }
  };

  return (
    <div className="character-set-selector">
      <label className="control-label">Character Set</label>
      
      <div className="radio-group">
        {CHARACTER_SETS.map((set) => (
          <label key={set.type} className="radio-option">
            <input
              type="radio"
              name="characterSet"
              value={set.type}
              checked={selectedType === set.type}
              onChange={() => handleTypeChange(set.type)}
            />
            <span className="radio-label">{set.label}</span>
          </label>
        ))}
      </div>

      {selectedType === 'CUSTOM' && (
        <div className="custom-input-container">
          <input
            type="text"
            value={customChars}
            onChange={handleCustomChange}
            placeholder="Enter custom characters..."
            className="custom-chars-input"
          />
          <div className="help-text">
            Tip: Include a space as the first character for blank displays
          </div>
        </div>
      )}

      <div className="character-preview">
        <strong>Available Characters:</strong>
        <div className="character-display">
          {state.config.characterSet.split('').map((char, index) => (
            <span key={index} className="character-chip">
              {char === ' ' ? '⎵' : char}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
} 