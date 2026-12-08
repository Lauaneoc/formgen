import { useEffect, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { EditorView } from '@codemirror/view';

interface DslEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function DslEditor({ value, onChange }: DslEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const makeScrollerKeyboardAccessible = () => {
      const scroller = container.querySelector<HTMLElement>('.cm-scroller');
      if (!scroller || scroller.tabIndex === 0) return;
      scroller.tabIndex = 0;
      scroller.setAttribute('aria-label', 'Área rolável do editor da especificação');
    };

    makeScrollerKeyboardAccessible();
    const observer = new globalThis.MutationObserver(makeScrollerKeyboardAccessible);
    observer.observe(container, { attributes: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="dsl-editor h-full [&_.cm-theme]:h-full [&_.cm-editor]:h-full [&_.cm-editor]:font-mono [&_.cm-editor]:text-[13px] [&_.cm-editor.cm-focused]:outline-2 [&_.cm-editor.cm-focused]:-outline-offset-2 [&_.cm-editor.cm-focused]:outline-[#23846e] [&_.cm-scroller]:h-full [&_.cm-gutters]:border-r-[#e0e4e1] [&_.cm-gutters]:bg-[#f2f4f1] [&_.cm-gutters]:text-[#59625d] [&_.cm-activeLine]:bg-[#edf7f3] [&_.cm-activeLineGutter]:bg-[#edf7f3]"
      ref={containerRef}
    >
      <CodeMirror
        aria-label="Editor da especificação do formulário"
        value={value}
        height="100%"
        minHeight="320px"
        extensions={[
          EditorView.contentAttributes.of({
            'aria-label': 'Editor da especificação do formulário',
          }),
        ]}
        onChange={onChange}
        basicSetup={{
          bracketMatching: true,
          closeBrackets: true,
          foldGutter: false,
          highlightActiveLine: true,
          highlightActiveLineGutter: true,
          lineNumbers: true,
        }}
      />
    </div>
  );
}
