import { useCallback, useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { fetchNote as requestNote, saveNote } from './api';
import jsPDF from 'jspdf';
import {
    FiSave,
    FiCopy,
    FiDownload,
    FiFileText,
    FiShare2,
    FiRefreshCw,
    FiMoreHorizontal,
    FiCommand,
    FiMoon,
    FiSun,
    FiX,
} from 'react-icons/fi';
import { toast, Toaster } from 'react-hot-toast';

const Note = () => {
    const { title } = useParams();
    const [description, setDescription] = useState('');
    const [updateStatus, setUpdateStatus] = useState(true);
    const [isAutoSave, setIsAutoSave] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [lastSaved, setLastSaved] = useState(null);
    const [showShortcuts, setShowShortcuts] = useState(false);
    const [showEditorMenu, setShowEditorMenu] = useState(false);
    const [isDarkTheme, setIsDarkTheme] = useState(true);
    const textareaRef = useRef(null);
    const gutterRef = useRef(null);
    const lastFetchedTitleRef = useRef(null);
    const latestDescriptionRef = useRef('');
    const savedDescriptionRef = useRef(null);
    const isAutoSaveRef = useRef(true);
    const saveInProgressRef = useRef(false);
    const saveAgainRef = useRef(false);
    const queuedManualSaveRef = useRef(false);
    const saveHandlerRef = useRef(null);
    const wordCount = description.trim() ? description.trim().split(/\s+/).length : 0;
    const lineNumbers = description.split('\n').map((_, index) => index + 1);

    const fetchNote = useCallback(async () => {
        setIsLoading(true);
        try {
            const note = await requestNote(title);
            if (note) {
                const content = note.description ?? '';
                latestDescriptionRef.current = content;
                savedDescriptionRef.current = content;
                setDescription(content);
                setUpdateStatus(true);
                setLastSaved(new Date());
            }
        } catch (error) {
            if (error.response?.status === 404) {
                latestDescriptionRef.current = '';
                savedDescriptionRef.current = null;
                setDescription('');
                setUpdateStatus(false);
                setLastSaved(null);
                toast('New note ready', { icon: '✨' });
            } else {
                console.error('Error fetching note:', error);
                toast.error('Failed to load note');
            }
        } finally {
            setIsLoading(false);
        }
    }, [title]);

    useEffect(() => {
        if (lastFetchedTitleRef.current === title) return;
        lastFetchedTitleRef.current = title;
        fetchNote();
    }, [fetchNote, title]);

    const handleChange = (event) => {
        latestDescriptionRef.current = event.target.value;
        setDescription(event.target.value);
        setUpdateStatus(false);
    };

    const handleSave = useCallback(async (isManual = false) => {
        if (saveInProgressRef.current) {
            saveAgainRef.current = true;
            queuedManualSaveRef.current ||= isManual;
            return;
        }

        const content = latestDescriptionRef.current;
        if (content === savedDescriptionRef.current) {
            setUpdateStatus(true);
            return;
        }

        saveInProgressRef.current = true;
        try {
            await saveNote(title, content);
            savedDescriptionRef.current = content;
            setLastSaved(new Date());
            if (latestDescriptionRef.current === content) {
                setUpdateStatus(true);
                if (isManual) toast.success('Saved successfully!');
            }
        } catch (error) {
            console.error('Error saving data:', error);
            toast.error('Failed to save');
        } finally {
            saveInProgressRef.current = false;
            const shouldSaveAgain = saveAgainRef.current;
            const shouldSaveManually = queuedManualSaveRef.current;
            saveAgainRef.current = false;
            queuedManualSaveRef.current = false;

            if (
                shouldSaveAgain &&
                latestDescriptionRef.current !== savedDescriptionRef.current &&
                (isAutoSaveRef.current || shouldSaveManually)
            ) {
                saveHandlerRef.current?.(shouldSaveManually);
            }
        }
    }, [title]);
    saveHandlerRef.current = handleSave;

    useEffect(() => {
        if (isAutoSave && !isLoading && !updateStatus) {
            const autoSaveTimeout = setTimeout(async () => {
                await handleSave();
            }, 1000);
            return () => clearTimeout(autoSaveTimeout);
        }
    }, [description, isAutoSave, isLoading, updateStatus, handleSave]);

    const handleToggleAutoSave = () => {
        const nextAutoSave = !isAutoSave;
        isAutoSaveRef.current = nextAutoSave;
        setIsAutoSave(nextAutoSave);
        toast(isAutoSave ? 'Auto-save disabled. Save manually.' : 'Auto-save enabled!', {
            icon: isAutoSave ? '⚠️' : '✅',
        });
    };

    const handleCopy = useCallback(() => {
        if (description.trim()) {
            navigator.clipboard.writeText(description);
            toast.success('Copied to clipboard!');
        } else {
            toast.error('Nothing to copy');
        }
    }, [description]);

    const handleExportTxt = () => {
        if (!description.trim()) {
            toast.error('Nothing to export');
            return;
        }
        const blob = new Blob([description], { type: 'text/plain' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${title}.txt`;
        link.click();
        toast.success('TXT file downloaded!');
    };

    const formatDateTime = (date) => {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        let hours = date.getHours();
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? String(hours).padStart(2, '0') : '12';
        return {
            formattedDate: `${day}/${month}/${year}`,
            formattedTime: `${hours}:${minutes}:${seconds} ${ampm}`,
        };
    };

    const handleExportPdf = () => {
        if (!description.trim()) {
            toast.error('Nothing to export');
            return;
        }
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
            putOnlyUsedFonts: true,
        });

        pdf.setFontSize(18);
        pdf.text(title, 10, 10);

        pdf.setFontSize(12);
        const pageHeight = pdf.internal.pageSize.height;
        const margin = 5;
        const textLines = pdf.splitTextToSize(description, pdf.internal.pageSize.width - margin * 2);

        let y = 20;
        for (let i = 0; i < textLines.length; i++) {
            if (y + 10 > pageHeight - margin - 60) {
                pdf.addPage();
                y = 10;
            }
            pdf.text(textLines[i], margin, y);
            y += 10;
        }

        const { formattedDate, formattedTime } = formatDateTime(new Date());
        const footerY = pageHeight - margin - 10;
        const footerText2 = `URL: ${window.location.href}`;
        const createdByText = 'Thank you for using txt-keep :) ';
        const footerText1 = `Exported on: ${formattedDate} ${formattedTime}`;
        const footerWidth = Math.max(
            pdf.getTextWidth(footerText1),
            pdf.getTextWidth(footerText2),
            pdf.getTextWidth(createdByText),
        );
        const footerX = pdf.internal.pageSize.width - footerWidth - margin;

        pdf.setFontSize(10);
        pdf.text(createdByText, footerX, footerY + 10);
        pdf.text(footerText1, footerX, footerY);
        pdf.text(footerText2, footerX, footerY + 5);
        pdf.save(`${title}.pdf`);
        toast.success('PDF file downloaded!');
    };

    const handleShare = async () => {
        if (!description.trim()) {
            toast.error('Nothing to share');
            return;
        }
        if (navigator.share) {
            try {
                await navigator.share({
                    title,
                    text: description,
                    url: window.location.href,
                });
                toast.success('Shared successfully!');
            } catch (error) {
                console.error('Error sharing:', error);
                toast.error('Sharing failed.');
            }
        } else {
            navigator.clipboard.writeText(window.location.href);
            toast.success('URL copied to clipboard!');
        }
    };

    const handleSelectAll = useCallback(() => {
        textareaRef.current?.select();
        toast.success('All text selected');
    }, []);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.ctrlKey || event.metaKey) {
                switch (event.key) {
                    case 's':
                        event.preventDefault();
                        handleSave(true);
                        break;
                    case 'a':
                        event.preventDefault();
                        handleSelectAll();
                        break;
                    case 'c':
                        if (event.shiftKey) {
                            event.preventDefault();
                            handleCopy();
                        }
                        break;
                    case 'z':
                        if (event.shiftKey) {
                            event.preventDefault();
                        }
                        break;
                    default:
                        break;
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [handleSave, handleCopy, handleSelectAll]);

    const formatLastSaved = (date) => {
        if (!date) return 'Never';
        const diff = new Date() - date;
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        return minutes > 0 ? `${minutes}m ${seconds}s ago` : `${seconds}s ago`;
    };

    return (
        <div className={`note-page editor-page${isDarkTheme ? ' is-dark' : ''}`}>
            <header className="note-header">
                <div className="editor-heading">
                    <a className="editor-brand" href="/" aria-label="txt-keep home">txt-keep</a>
                    <span className="editor-separator">/</span>
                    <span className="note-title" title={title}>{title}</span>
                    <span className={`editor-saved${updateStatus ? ' is-saved' : ' is-unsaved'}`} aria-live="polite">
                        <span className="editor-saved-dot" />
                        {isLoading ? 'Loading' : updateStatus ? 'Saved' : isAutoSave ? 'Saving' : 'Unsaved'}
                    </span>
                </div>
                <div className="editor-actions">
                    <button className="editor-icon-button" onClick={handleCopy} title="Copy text (Ctrl+Shift+C)" aria-label="Copy text">
                        <FiCopy aria-hidden="true" />
                    </button>
                    <button
                        className="editor-icon-button"
                        onClick={() => setIsDarkTheme(!isDarkTheme)}
                        title={`Switch to ${isDarkTheme ? 'light' : 'dark'} theme`}
                        aria-label={`Switch to ${isDarkTheme ? 'light' : 'dark'} theme`}
                    >
                        {isDarkTheme ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />}
                    </button>
                    <button
                        className="editor-icon-button"
                        onClick={() => setShowEditorMenu(!showEditorMenu)}
                        title="Editor options"
                        aria-label="Editor options"
                        aria-expanded={showEditorMenu}
                    >
                        <FiMoreHorizontal aria-hidden="true" />
                    </button>
                </div>
                {showEditorMenu && (
                    <div className="editor-menu">
                        <div className="editor-menu-status">
                            <span className={`status-indicator${updateStatus ? '' : ' is-unsaved'}`} />
                            <span>{updateStatus ? 'Saved' : 'Unsaved changes'}</span>
                            {lastSaved && <span className="editor-save-time">{formatLastSaved(lastSaved)}</span>}
                        </div>
                        {!isAutoSave && (
                            <button className="editor-menu-item" onClick={() => handleSave(true)} disabled={updateStatus}>
                                <FiSave aria-hidden="true" /> Save
                            </button>
                        )}
                        <button className="editor-menu-item" onClick={handleShare}>
                            <FiShare2 aria-hidden="true" /> Share
                        </button>
                        <button className="editor-menu-item" onClick={handleExportTxt}>
                            <FiDownload aria-hidden="true" /> Download .txt
                        </button>
                        <button className="editor-menu-item" onClick={handleExportPdf}>
                            <FiFileText aria-hidden="true" /> Download .pdf
                        </button>
                        <button className="editor-menu-item" onClick={fetchNote}>
                            <FiRefreshCw aria-hidden="true" /> Reload note
                        </button>
                        <button className="editor-menu-item" onClick={() => setShowShortcuts(true)}>
                            <FiCommand aria-hidden="true" /> Keyboard shortcuts
                        </button>
                        <label className="editor-auto-save">
                            <input type="checkbox" checked={isAutoSave} onChange={handleToggleAutoSave} />
                            Auto-save
                        </label>
                        <div className="editor-menu-stats">{wordCount} words · {description.length} characters</div>
                    </div>
                )}
            </header>

            <main className="editor-workspace">
                {isLoading ? (
                    <div className="note-loading" role="status">Loading note...</div>
                ) : (
                    <div className="editor-content">
                        <div className="editor-gutter" ref={gutterRef} aria-hidden="true">
                            {lineNumbers.map((line) => <span key={line}>{line}</span>)}
                        </div>
                        <textarea
                            ref={textareaRef}
                            aria-label={`Text for note ${title}`}
                            placeholder=""
                            value={description}
                            onChange={handleChange}
                            onScroll={(event) => {
                                if (gutterRef.current) {
                                    gutterRef.current.scrollTop = event.currentTarget.scrollTop;
                                }
                            }}
                            wrap="off"
                            spellCheck={false}
                        />
                    </div>
                )}
            </main>

            {showShortcuts && (
                <div className="shortcuts-backdrop" onClick={() => setShowShortcuts(false)}>
                    <section
                        className="shortcuts-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="shortcuts-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button onClick={() => setShowShortcuts(false)} aria-label="Close shortcuts">
                            <FiX aria-hidden="true" />
                        </button>
                        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
                        <div className="shortcut-row"><span>Save</span><kbd>Ctrl + S</kbd></div>
                        <div className="shortcut-row"><span>Select all</span><kbd>Ctrl + A</kbd></div>
                        <div className="shortcut-row"><span>Copy text</span><kbd>Ctrl + Shift + C</kbd></div>
                    </section>
                </div>
            )}

            <Toaster
                position="bottom-center"
                toastOptions={{
                    style: {
                        background: '#171717',
                        color: '#fff',
                        border: '1px solid #333',
                        borderRadius: '6px',
                        fontSize: '13px',
                        boxShadow: '0 8px 24px rgb(0 0 0 / 12%)',
                    },
                    duration: 3000,
                }}
            />

        </div>
    );
};

export default Note;
