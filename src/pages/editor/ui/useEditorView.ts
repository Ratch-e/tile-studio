import { useState } from 'react';

export type ViewDraft = {
  markupVisible: boolean;
  compareOriginal: boolean;
};

export function useEditorView(draft?: ViewDraft) {
  const [markupVisible, setMarkupVisible] = useState(draft?.markupVisible ?? true);
  const [compareOriginal, setCompareOriginal] = useState(draft?.compareOriginal ?? false);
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
