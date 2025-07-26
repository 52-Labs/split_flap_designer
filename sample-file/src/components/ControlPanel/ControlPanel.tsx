import React from 'react';
import { TextInput } from './TextInput';
import { CharacterSetSelector } from './CharacterSetSelector';
import { DisplaySettings } from './DisplaySettings';
import { ThemeSelector } from './ThemeSelector';
import { useBuilder } from '../../context/BuilderContext';

export function ControlPanel() {
  const { resetToDefaults } = useBuilder();

  return (
    <div className="control-panel">
      <div className="panel-header">
        <h2>Display Controls</h2>
        <button 
          onClick={resetToDefaults}
          className="reset-button"
          type="button"
        >
          Reset to Defaults
        </button>
      </div>

      <div className="control-sections">
        <section className="control-section">
          <TextInput />
        </section>

        <section className="control-section">
          <CharacterSetSelector />
        </section>

        <section className="control-section">
          <DisplaySettings />
        </section>

        <section className="control-section">
          <ThemeSelector />
        </section>
      </div>
    </div>
  );
} 