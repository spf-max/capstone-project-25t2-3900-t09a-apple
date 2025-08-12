import React, { useEffect, useRef, useState, useCallback } from 'react';
import EasyMDE from 'easymde';
import { marked } from 'marked';
import 'easymde/dist/easymde.min.css';
import './TextEditor.css';

const TextEditor = ({ 
  value = '', 
  onChange, 
  placeholder = 'Enter text...', 
  height = '200px',
  toolbar = 'default',
  disabled = false
}) => {
  const textareaRef = useRef(null);
  const editorRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  const handleChange = useCallback((content) => {
    if (onChange) {
      onChange(content);
    }
  }, [onChange]);

  useEffect(() => {
    marked.setOptions({
      breaks: true,
      gfm: true,
      sanitize: false,
      smartLists: true,
      smartypants: false
    });
  }, []);

  const getToolbarConfig = (type) => {
    const configs = {
      minimal: [
        'bold', 'italic', '|',
        'unordered-list', 'ordered-list', '|',
        'link', '|',
        'preview'
      ],
      default: [
        'bold', 'italic', 'strikethrough', '|',
        'heading-1', 'heading-2', 'heading-3', '|',
        'unordered-list', 'ordered-list', '|',
        'link', '|',
        'preview', 'side-by-side', 'fullscreen'
      ],
      full: [
        'bold', 'italic', 'strikethrough', '|',
        'heading-1', 'heading-2', 'heading-3', '|',
        'code', 'quote', '|',
        'unordered-list', 'ordered-list', '|',
        'link', 'table', '|',
        'preview', 'side-by-side', 'fullscreen', '|',
        'guide'
      ]
    };
    return configs[type] || configs.default;
  };

  useEffect(() => {
    if (textareaRef.current && !editorRef.current) {
      editorRef.current = new EasyMDE({
        element: textareaRef.current,
        placeholder: placeholder,
        initialValue: value,
        spellChecker: false,
        status: false,
        toolbar: getToolbarConfig(toolbar),
        autoDownloadFontAwesome: false,
        previewRender: function(plainText) {
          try {
            return marked.parse(plainText);
          } catch (error) {
            console.error('Markdown parsing error:', error);
            return plainText;
          }
        },
        renderingConfig: {
          singleLineBreaks: false,
          codeSyntaxHighlighting: true,
        },
        insertTexts: {
          horizontalRule: ['', '\n\n-----\n\n'],
          image: ['![](http://', ')'],
          link: ['[', '](http://)'],
          table: [
            '',
            '\n\n| Column 1 | Column 2 | Column 3 |\n| -------- | -------- | -------- |\n| Text     | Text     | Text     |\n\n'
          ],
        },
        parsingConfig: {
          allowAtxHeaderWithoutSpace: true,
          strikethrough: false,
          underscoresBreakWords: true,
        },
        previewClass: "editor-preview",
        sideBySideFullscreen: false,
      });

      const codeMirror = editorRef.current.codemirror;
      codeMirror.setSize(null, height);

      editorRef.current.codemirror.on('change', () => {
        const content = editorRef.current.value();
        handleChange(content);
      });

      setIsReady(true);
    }

    return () => {
      if (editorRef.current) {
        editorRef.current.toTextArea();
        editorRef.current = null;
      }
    };
  }, [height, handleChange, placeholder, toolbar, value]);

  useEffect(() => {
    if (editorRef.current && isReady && value !== editorRef.current.value()) {
      editorRef.current.value(value);
    }
  }, [value, isReady]);

  useEffect(() => {
    if (editorRef.current && isReady) {
      editorRef.current.codemirror.setOption('readOnly', disabled);
    }
  }, [disabled, isReady]);

  return (
    <div className={`text-editor-wrapper ${disabled ? 'disabled' : ''}`}>
      <textarea ref={textareaRef} style={{ display: 'none' }} />
    </div>
  );
};

export default TextEditor;
