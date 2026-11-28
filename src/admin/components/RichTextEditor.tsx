import Image from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  PenLine,
  Quote,
  Redo2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui';
import { uploadDepartmentAsset, type MediaFolder } from '../../lib/firebase';
import { sanitizeRichHtml } from '../../lib/format';
import { AdminInput } from './FormField';

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  uploadFolder?: MediaFolder;
  minHeightClass?: string;
}

function isSafeLinkHref(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('mailto:')
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write scholarly content here...',
  uploadFolder = 'posts',
  minHeightClass = 'min-h-[260px]',
}: RichTextEditorProps) {
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkDraft, setLinkDraft] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const lastEmittedRef = useRef<string>(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        autolink: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class: `scholarly-prose max-w-none px-4 py-3.5 text-sm text-ink focus:outline-none ${minHeightClass}`,
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      const html = activeEditor.getHTML();
      const cleaned = sanitizeRichHtml(html);
      lastEmittedRef.current = cleaned;
      onChange(cleaned);
    },
  });

  // Sync external value resets (e.g., switching edited item or resetting form)
  useEffect(() => {
    if (!editor) return;
    if (value !== lastEmittedRef.current && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
      lastEmittedRef.current = value;
    }
  }, [value, editor]);

  const openLinkPopover = () => {
    if (!editor) return;
    const current = (editor.getAttributes('link').href as string | undefined) ?? '';
    setLinkDraft(current);
    setLinkError(null);
    setLinkOpen(true);
  };

  const applyLink = () => {
    if (!editor) return;
    const trimmed = linkDraft.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkOpen(false);
      return;
    }
    if (!isSafeLinkHref(trimmed)) {
      setLinkError('Use a valid https://, http://, /, or mailto: URL.');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    setLinkOpen(false);
  };

  const handleInlineImageUpload = async (file: File) => {
    if (!editor) return;
    setUploadError(null);
    setImageUploading(true);
    try {
      const { url } = await uploadDepartmentAsset(uploadFolder, file);
      editor
        .chain()
        .focus()
        .setImage({
          src: url,
          alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
        })
        .run();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload inline image to Storage.',
      );
    } finally {
      setImageUploading(false);
      if (imageInputRef.current) {
        imageInputRef.current.value = '';
      }
    }
  };

  const toolBtn = (active: boolean) =>
    `inline-flex h-7 w-7 items-center justify-center rounded-xs border text-xs transition-colors ${
      active
        ? 'border-primary/35 bg-primary-soft text-primary'
        : 'border-transparent text-muted hover:border-border hover:bg-surface hover:text-ink'
    }`;

  return (
    <div className="overflow-hidden rounded-sm border border-border bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleInlineImageUpload(file);
        }}
        className="sr-only"
      />

      {/* Toolbar & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg/65 px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {mode === 'write' && editor ? (
            <>
              <button
                type="button"
                title="Bold"
                aria-label="Bold"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={toolBtn(editor.isActive('bold'))}
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Italic"
                aria-label="Italic"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={toolBtn(editor.isActive('italic'))}
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Underline"
                aria-label="Underline"
                onClick={() => editor.chain().focus().toggleUnderline().run()}
                className={toolBtn(editor.isActive('underline'))}
              >
                <UnderlineIcon className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

              <button
                type="button"
                title="Heading 2"
                aria-label="Heading 2"
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={toolBtn(editor.isActive('heading', { level: 2 }))}
              >
                <Heading2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Heading 3"
                aria-label="Heading 3"
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                className={toolBtn(editor.isActive('heading', { level: 3 }))}
              >
                <Heading3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Blockquote"
                aria-label="Blockquote"
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                className={toolBtn(editor.isActive('blockquote'))}
              >
                <Quote className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

              <button
                type="button"
                title="Bullet list"
                aria-label="Bullet list"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={toolBtn(editor.isActive('bulletList'))}
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Numbered list"
                aria-label="Numbered list"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={toolBtn(editor.isActive('orderedList'))}
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

              <button
                type="button"
                title="Insert link"
                aria-label="Insert link"
                onClick={openLinkPopover}
                className={toolBtn(editor.isActive('link'))}
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
              {editor.isActive('link') ? (
                <button
                  type="button"
                  title="Remove link"
                  aria-label="Remove link"
                  onClick={() => editor.chain().focus().unsetLink().run()}
                  className={toolBtn(false)}
                >
                  <Unlink className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <button
                type="button"
                title="Upload inline image"
                aria-label="Upload inline image"
                disabled={imageUploading}
                onClick={() => imageInputRef.current?.click()}
                className={toolBtn(false)}
              >
                <ImagePlus className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

              <button
                type="button"
                title="Undo"
                aria-label="Undo"
                disabled={!editor.can().undo()}
                onClick={() => editor.chain().focus().undo().run()}
                className={`${toolBtn(false)} disabled:opacity-40`}
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Redo"
                aria-label="Redo"
                disabled={!editor.can().redo()}
                onClick={() => editor.chain().focus().redo().run()}
                className={`${toolBtn(false)} disabled:opacity-40`}
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <span className="px-1 text-xs text-muted">Rendered public preview (sanitized HTML)</span>
          )}
        </div>

        {/* Write / Preview tabs */}
        <div className="inline-flex rounded-xs border border-border bg-surface p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`inline-flex items-center gap-1 rounded-xs px-2.5 py-1 font-medium transition-colors ${
              mode === 'write' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <PenLine className="h-3 w-3" aria-hidden="true" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`inline-flex items-center gap-1 rounded-xs px-2.5 py-1 font-medium transition-colors ${
              mode === 'preview' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* Inline Link Bar */}
      {linkOpen && mode === 'write' ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-bg/50 px-3 py-2">
          <AdminInput
            type="url"
            value={linkDraft}
            onChange={(e) => {
              setLinkDraft(e.target.value);
              setLinkError(null);
            }}
            placeholder="https://example.edu/paper or /journal"
            className="max-w-sm py-1.5 text-xs"
          />
          <Button type="button" size="sm" variant="primary" onClick={applyLink}>
            Apply
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setLinkOpen(false);
              setLinkError(null);
            }}
          >
            Cancel
          </Button>
          {linkError ? <span className="text-xs text-danger">{linkError}</span> : null}
        </div>
      ) : null}

      {imageUploading ? (
        <div className="border-b border-border bg-primary-soft/60 px-3 py-1.5 text-xs text-primary">
          Uploading inline image to Firebase Storage…
        </div>
      ) : null}
      {uploadError ? (
        <div role="alert" className="border-b border-danger/30 bg-danger/5 px-3 py-1.5 text-xs text-danger">
          {uploadError}
        </div>
      ) : null}

      {/* Editor or Sanitized Live Preview */}
      {mode === 'write' ? (
        <EditorContent editor={editor} />
      ) : (
        <div className={`px-5 py-4 ${minHeightClass}`}>
          {value && value.trim() ? (
            <div
              className="scholarly-prose"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(value) }}
            />
          ) : (
            <p className="text-sm italic text-muted">Nothing written yet to preview.</p>
          )}
        </div>
      )}
    </div>
  );
}
