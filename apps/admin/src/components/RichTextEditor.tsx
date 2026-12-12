'use client';

import { useEffect, useRef } from 'react';
import { Bold, Italic, Link as LinkIcon, List, ListOrdered, Redo2, RemoveFormatting, Underline, Undo2 } from 'lucide-react';

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  minHeight?: number;
};

function sanitizeEditorHtml(raw: string): string {
  if (typeof window === 'undefined' || !raw) return raw;
  const doc = new DOMParser().parseFromString(raw, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,meta,link').forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      } else if ((name === 'href' || name === 'src') && !/^(https?:\/\/|mailto:|tel:|\/(?!\/))/i.test(val)) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
}

export function RichTextEditor({ value, onChange, minHeight = 280 }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clean = sanitizeEditorHtml(value);
    if (editorRef.current && document.activeElement !== editorRef.current && editorRef.current.innerHTML !== clean) {
      editorRef.current.innerHTML = clean;
    }
  }, [value]);

  const command = (name: string, argument?: string) => {
    editorRef.current?.focus();
    document.execCommand(name, false, argument);
    onChange(sanitizeEditorHtml(editorRef.current?.innerHTML || ''));
  };

  const createLink = () => {
    const href = window.prompt('Enter the link URL (https://..., mailto:..., or /path)')?.trim();
    if (!href) return;
    if (!/^(https?:\/\/|mailto:|tel:|\/(?!\/))/i.test(href)) {
      window.alert('Please enter a valid https://, mailto:, tel:, or relative / link.');
      return;
    }
    command('createLink', href);
  };

  const controls = [
    { label: 'Bold', icon: Bold, commandName: 'bold' },
    { label: 'Italic', icon: Italic, commandName: 'italic' },
    { label: 'Underline', icon: Underline, commandName: 'underline' },
    { label: 'Bulleted list', icon: List, commandName: 'insertUnorderedList' },
    { label: 'Numbered list', icon: ListOrdered, commandName: 'insertOrderedList' },
    { label: 'Undo', icon: Undo2, commandName: 'undo' },
    { label: 'Redo', icon: Redo2, commandName: 'redo' },
    { label: 'Clear formatting', icon: RemoveFormatting, commandName: 'removeFormat' },
  ];

  return (
    <div className="overflow-hidden rounded-md border bg-background">
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/40 p-2">
        <select
          aria-label="Text style"
          value=""
          onChange={(event) => {
            if (event.target.value) command('formatBlock', event.target.value);
          }}
          className="h-8 rounded border bg-background px-2 text-sm text-foreground"
        >
          <option value="" disabled>
            Format block…
          </option>
          <option value="p">Paragraph</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="blockquote">Quote</option>
        </select>
        {controls.map(({ label, icon: Icon, commandName }) => (
          <button key={label} type="button" onClick={() => command(commandName)} title={label} aria-label={label} className="rounded p-2 hover:bg-accent">
            <Icon className="h-4 w-4" />
          </button>
        ))}
        <button type="button" onClick={createLink} title="Link" aria-label="Link" className="rounded p-2 hover:bg-accent">
          <LinkIcon className="h-4 w-4" />
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        className="max-w-none bg-background p-4 text-sm leading-relaxed text-foreground outline-none [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:italic [&_a]:underline"
        style={{ minHeight }}
      />
    </div>
  );
}
