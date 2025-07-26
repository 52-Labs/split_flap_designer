import React, { useState, useEffect, useCallback } from 'react';
import debounce from 'lodash.debounce';
import { useBuilder } from '../../context/BuilderContext';

export function TextInput() {
  const { state, updateConfig } = useBuilder();
  const [localValue, setLocalValue] = useState(state.config.text);
  const [charCount, setCharCount] = useState(state.config.text.length);

  // Debounced update function
  const debouncedUpdate = useCallback(
    debounce((value: string) => {
      updateConfig({ text: value.toUpperCase() });
    }, 250),
    [updateConfig]
  );

  // Update local state and trigger debounced update
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalValue(value);
    setCharCount(value.length);
    debouncedUpdate(value);
  };

  // Sync with external state changes
  useEffect(() => {
    setLocalValue(state.config.text);
    setCharCount(state.config.text.length);
  }, [state.config.text]);

  return (
    <div className="text-input-container">
      <label htmlFor="text-input" className="control-label">
        Display Text
      </label>
      <div className="input-with-counter">
        <input
          id="text-input"
          type="text"
          value={localValue}
          onChange={handleChange}
          className="text-input"
          placeholder="Enter your text..."
          maxLength={50}
        />
        <div className="character-counter">
          <span className={charCount > state.config.length ? 'over-limit' : ''}>
            {charCount}
          </span>
          <span className="separator">/</span>
          <span>{state.config.length}</span>
        </div>
      </div>
      {charCount > state.config.length && (
        <div className="warning-message">
          Text is longer than display length. Extra characters will be truncated.
        </div>
      )}
    </div>
  );
} 