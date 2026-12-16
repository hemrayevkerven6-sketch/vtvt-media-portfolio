import type { Editor } from '@tiptap/react';
import { Icon } from '../Icon';

interface Props {
  editor: Editor | null;
  onImage: () => void;
  onTemplate: () => void;
}

export function EditorToolbar({ editor, onImage, onTemplate }: Props) {
  if (!editor) return null;

  const button = (
    label: string,
    icon: Parameters<typeof Icon>[0]['name'],
    action: () => void,
    active = false,
    text?: string,
  ) => (
    <button
      type="button"
      className={`tb${active ? ' tb--active' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={action}
    >
      {text ? <span style={{ fontSize: 12 }}>{text}</span> : <Icon name={icon} size={16} />}
    </button>
  );

  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL', previous ?? 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <div className="toolbar__group">
        {button('Undo', 'undo', () => editor.chain().focus().undo().run())}
        {button('Redo', 'redo', () => editor.chain().focus().redo().run())}
      </div>

      <div className="toolbar__group">
        {button('Heading 1', 'h1', () => editor.chain().focus().toggleHeading({ level: 1 }).run(), editor.isActive('heading', { level: 1 }))}
        {button('Heading 2', 'h2', () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 }))}
        {button('Heading 3', 'h3', () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive('heading', { level: 3 }))}
      </div>

      <div className="toolbar__group">
        {button('Bold', 'bold', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
        {button('Italic', 'italic', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
        {button('Underline', 'underline', () => editor.chain().focus().toggleUnderline().run(), editor.isActive('underline'))}
        {button('Strikethrough', 'strike', () => editor.chain().focus().toggleStrike().run(), editor.isActive('strike'))}
        {button('Code', 'code', () => editor.chain().focus().toggleCode().run(), editor.isActive('code'))}
      </div>

      <div className="toolbar__group">
        {button('Bullet list', 'list', () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
        {button('Numbered list', 'ordered', () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
        {button('Quote', 'quote', () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote'))}
        {button('Code block', 'code', () => editor.chain().focus().toggleCodeBlock().run(), editor.isActive('codeBlock'))}
      </div>

      <div className="toolbar__group">
        {button('Link', 'link', setLink, editor.isActive('link'))}
        {button('Image', 'image', onImage)}
        {button(
          'Table',
          'table',
          () =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run(),
        )}
        {button('Divider', 'minus', () => editor.chain().focus().setHorizontalRule().run())}
        {button('Template', 'sparkles', onTemplate, false, 'Template')}
      </div>
    </div>
  );
}
