import { useState } from 'react';

export function useEditorView() {
  const [markupVisible, setMarkupVisible] = useState(true);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [dragging, setDragging] = useState(false);

  function showMarking() {
    setCompareOriginal(false);
    setMarkupVisible(true);
  }

  return {
    markupVisible,
    compareOriginal,
    dragging,
    setDragging,
    showMarkup: !compareOriginal && (markupVisible || dragging),
    showTexture: !compareOriginal && !dragging,
    showMarking,
    showSample: () => setCompareOriginal(false),
    toggleMarkup: () => setMarkupVisible((value) => !value),
    toggleCompare: () => setCompareOriginal((value) => !value),
  };
}

export type EditorView = ReturnType<typeof useEditorView>;
