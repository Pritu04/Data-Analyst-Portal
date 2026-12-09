import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Check,
  ChevronDown,
  ChevronUp,
  Code,
  Eraser,
  FileCode2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  NotebookPen,
  Quote,
  Save,
  Strikethrough,
  Trash2,
  Underline,
} from 'lucide-react';
import { Lesson, LessonNote } from '../../types/portal';
import { sanitizeLinkHref, sanitizeRichTextHtml } from '../../lib/richTextSanitizer';

interface LessonNotesPanelProps {
  lesson: Lesson;
  moduleId: string;
  note?: LessonNote;
  onSaveNote: (params: {
    lessonId: string;
    moduleId: string;
    title: string;
    contentHtml: string;
  }) => Promise<LessonNote | null>;
  onDeleteNote: (lessonId: string) => Promise<void>;
}

function formatSavedTimestamp(iso?: string): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const LessonNotesPanel: React.FC<LessonNotesPanelProps> = ({
  lesson,
  moduleId,
  note,
  onSaveNote,
  onDeleteNote,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [isExpanded, setIsExpanded] = useState(true);
  const [draftHtml, setDraftHtml] = useState<string>(note?.contentHtml || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState('');

  // Sync editor DOM cleanly only when switching lessons or receiving a newer saved note
  useEffect(() => {
    const cleanInitial = sanitizeRichTextHtml(note?.contentHtml || '').html;
    setDraftHtml(cleanInitial);
    setConfirmDelete(false);
    setErrorMsg('');
    setShowLinkInput(false);
    setLinkError('');
    if (editorRef.current && editorRef.current.innerHTML !== cleanInitial) {
      editorRef.current.innerHTML = cleanInitial;
    }
  }, [lesson.id, note?.id, note?.updatedAt, note?.contentHtml]);

  const sanitizedDraft = useMemo(() => sanitizeRichTextHtml(draftHtml), [draftHtml]);
  const sanitizedSaved = useMemo(
    () => sanitizeRichTextHtml(note?.contentHtml || ''),
    [note?.contentHtml]
  );

  const hasUnsavedChanges = sanitizedDraft.html !== sanitizedSaved.html;
  const wordCount = sanitizedDraft.plainText
    ? sanitizedDraft.plainText.split(/\s+/).filter(Boolean).length
    : 0;
  const charCount = sanitizedDraft.plainText.length;

  const syncFromEditor = () => {
    if (!editorRef.current) return;
    setDraftHtml(editorRef.current.innerHTML);
    setJustSaved(false);
    setErrorMsg('');
  };

  const runExecCommand = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    try {
      document.execCommand(command, false, value);
    } catch {
      // Ignore unsupported browser commands gracefully
    }
    syncFromEditor();
  };

  const toggleBlockFormat = (tag: 'H3' | 'BLOCKQUOTE' | 'PRE' | 'P') => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const current = (document.queryCommandValue('formatBlock') || '').toUpperCase();
    const targetTag = current === tag ? 'P' : tag;
    try {
      document.execCommand('formatBlock', false, `<${targetTag}>`);
    } catch {
      document.execCommand('formatBlock', false, targetTag);
    }
    syncFromEditor();
  };

  const insertInlineCode = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) return;

    const selectedText = range.toString();
    const codeEl = document.createElement('code');
    codeEl.textContent = selectedText || 'code';
    range.deleteContents();
    range.insertNode(codeEl);

    const afterRange = document.createRange();
    afterRange.setStartAfter(codeEl);
    afterRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(afterRange);
    syncFromEditor();
  };

  const handleOpenLinkPopover = () => {
    setLinkError('');
    const selection = window.getSelection();
    if (
      selection &&
      selection.rangeCount > 0 &&
      editorRef.current &&
      editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer)
    ) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
    setLinkUrl('https://');
    setShowLinkInput((prev) => !prev);
  };

  const handleApplyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = sanitizeLinkHref(linkUrl);
    if (!safeUrl) {
      setLinkError('Enter a valid URL starting with http:// or https://');
      return;
    }
    if (!editorRef.current) return;
    editorRef.current.focus();

    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }

    const selectedText = selection ? selection.toString().trim() : '';
    if (selectedText) {
      document.execCommand('createLink', false, safeUrl);
    } else if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const anchor = document.createElement('a');
      anchor.href = safeUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.textContent = safeUrl;
      range.insertNode(anchor);
      const afterRange = document.createRange();
      afterRange.setStartAfter(anchor);
      afterRange.collapse(true);
      selection.removeAllRanges();
      selection.addRange(afterRange);
    }

    // Re-sanitize DOM after link insertion
    const cleaned = sanitizeRichTextHtml(editorRef.current.innerHTML).html;
    editorRef.current.innerHTML = cleaned;
    setDraftHtml(cleaned);
    setShowLinkInput(false);
    setLinkError('');
    setJustSaved(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const htmlData = e.clipboardData.getData('text/html');
    const textData = e.clipboardData.getData('text/plain');
    if (!htmlData && !textData) return;

    e.preventDefault();
    if (htmlData) {
      const cleaned = sanitizeRichTextHtml(htmlData).html;
      if (cleaned) {
        document.execCommand('insertHTML', false, cleaned);
        syncFromEditor();
        return;
      }
    }
    document.execCommand('insertText', false, textData);
    syncFromEditor();
  };

  const handleSave = async () => {
    if (saving || deleting) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const rawHtml = editorRef.current ? editorRef.current.innerHTML : draftHtml;
      const sanitized = sanitizeRichTextHtml(rawHtml);
      if (editorRef.current && editorRef.current.innerHTML !== sanitized.html) {
        editorRef.current.innerHTML = sanitized.html;
      }
      setDraftHtml(sanitized.html);

      await onSaveNote({
        lessonId: lesson.id,
        moduleId,
        title: lesson.title,
        contentHtml: sanitized.html,
      });
      setJustSaved(true);
      setConfirmDelete(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save lesson notes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (saving || deleting) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await onDeleteNote(lesson.id);
      if (editorRef.current) {
        editorRef.current.innerHTML = '';
      }
      setDraftHtml('');
      setConfirmDelete(false);
      setJustSaved(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete lesson notes.');
    } finally {
      setDeleting(false);
    }
  };

  const savedLabel = formatSavedTimestamp(note?.updatedAt);

  return (
    <section
      aria-label="Personal lesson notes"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
    >
      {/* Header */}
      <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
            <NotebookPen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Personal Lesson Notes</h3>
              {hasUnsavedChanges ? (
                <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Unsaved changes
                </span>
              ) : note ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Check className="w-3 h-3" />
                  Saved{savedLabel ? ` · ${savedLabel}` : ''}
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">Private to your account</span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Notes for: {lesson.title}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Hide Editor
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              {note ? 'Open Saved Note' : 'Write Notes'}
            </>
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-3">
          {/* Rich Text Formatting Toolbar */}
          <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-50 border border-slate-200 rounded-lg">
            <ToolbarButton
              label="Heading"
              onClick={() => toggleBlockFormat('H3')}
              icon={<Heading3 className="w-3.5 h-3.5" />}
            />
            <ToolbarDivider />
            <ToolbarButton
              label="Bold (Ctrl+B)"
              onClick={() => runExecCommand('bold')}
              icon={<Bold className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Italic (Ctrl+I)"
              onClick={() => runExecCommand('italic')}
              icon={<Italic className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Underline (Ctrl+U)"
              onClick={() => runExecCommand('underline')}
              icon={<Underline className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Strikethrough"
              onClick={() => runExecCommand('strikeThrough')}
              icon={<Strikethrough className="w-3.5 h-3.5" />}
            />
            <ToolbarDivider />
            <ToolbarButton
              label="Bulleted List"
              onClick={() => runExecCommand('insertUnorderedList')}
              icon={<List className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Numbered List"
              onClick={() => runExecCommand('insertOrderedList')}
              icon={<ListOrdered className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Quote"
              onClick={() => toggleBlockFormat('BLOCKQUOTE')}
              icon={<Quote className="w-3.5 h-3.5" />}
            />
            <ToolbarDivider />
            <ToolbarButton
              label="Inline Code"
              onClick={insertInlineCode}
              icon={<Code className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Code Block"
              onClick={() => toggleBlockFormat('PRE')}
              icon={<FileCode2 className="w-3.5 h-3.5" />}
            />
            <ToolbarButton
              label="Insert Link"
              onClick={handleOpenLinkPopover}
              icon={<Link2 className="w-3.5 h-3.5" />}
              active={showLinkInput}
            />
            <ToolbarDivider />
            <ToolbarButton
              label="Clear Formatting"
              onClick={() => runExecCommand('removeFormat')}
              icon={<Eraser className="w-3.5 h-3.5" />}
            />
          </div>

          {/* Inline Link Insertion Bar */}
          {showLinkInput && (
            <form
              onSubmit={handleApplyLink}
              className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 flex flex-wrap items-center gap-2"
            >
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  setLinkError('');
                }}
                placeholder="https://example.com/reference"
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                Apply Link
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLinkInput(false);
                  setLinkError('');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Cancel
              </button>
              {linkError && (
                <p className="w-full text-[11px] text-rose-700 font-medium">{linkError}</p>
              )}
            </form>
          )}

          {/* Rich Text Editor Surface */}
          <div className="relative">
            {!sanitizedDraft.plainText && (
              <div className="pointer-events-none absolute top-3.5 left-4 right-4 text-sm text-slate-400 select-none">
                Jot down key takeaways, SQL/DAX/Python snippets, formula reminders, or questions for{' '}
                <span className="font-medium text-slate-500">{lesson.title}</span>...
              </div>
            )}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label={`Personal notes editor for ${lesson.title}`}
              onInput={syncFromEditor}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  void handleSave();
                }
              }}
              className="min-h-[160px] max-h-[420px] overflow-y-auto px-4 py-3.5 text-sm text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 leading-relaxed [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1.5 [&_li]:my-0.5 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-300 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-2 [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:font-mono [&_pre]:text-xs [&_pre]:overflow-x-auto [&_pre]:my-2 [&_code]:bg-slate-100 [&_code]:text-rose-700 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_code]:text-xs [&_a]:text-blue-600 [&_a]:underline"
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
              <span>
                {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount} chars
              </span>
              <span className="hidden sm:inline text-slate-400">Tip: Press Ctrl/Cmd + S to save</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(note || sanitizedDraft.plainText) && (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
                    <span className="text-xs font-medium text-rose-800">Delete note?</span>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDelete()}
                      className="px-2 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded disabled:opacity-50"
                    >
                      {deleting ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 text-xs font-medium text-slate-700 hover:bg-white rounded"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={saving || deleting}
                    onClick={() => {
                      if (!note && sanitizedDraft.plainText) {
                        if (editorRef.current) editorRef.current.innerHTML = '';
                        setDraftHtml('');
                        return;
                      }
                      setConfirmDelete(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {note ? 'Delete Note' : 'Clear Draft'}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={saving || deleting || (!hasUnsavedChanges && Boolean(note)) || (!note && !sanitizedDraft.plainText)}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {justSaved && !hasUnsavedChanges ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Saved
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Notes'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const ToolbarButton: React.FC<{
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
  active?: boolean;
}> = ({ label, onClick, icon, active }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`p-1.5 rounded-md border transition-colors ${
      active
        ? 'bg-blue-100 text-blue-800 border-blue-300'
        : 'bg-white text-slate-700 border-transparent hover:border-slate-200 hover:bg-slate-100'
    }`}
  >
    {icon}
  </button>
);

const ToolbarDivider: React.FC = () => (
  <span aria-hidden="true" className="w-px h-5 bg-slate-200 mx-0.5" />
);
