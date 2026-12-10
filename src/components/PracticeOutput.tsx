import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  PencilLine,
  Undo2,
} from 'lucide-react';
import {
  bakeryContent,
  downloadSample,
  handoffBrief,
  sourceNotebook,
} from '../lib/practiceOutput';
import './bakery-sample.css';
import {
  formatListing,
  listings,
  reportSections,
  researchNotes,
  type PracticeTask,
} from '../data/practice';
import type { Oversight } from '../data/workbench';
import type { EnrichedPairing, WorkloadAssumptions } from '../types/swarmpair';

interface OutputProps {
  task: PracticeTask;
  ready: boolean;
  alternate: boolean;
  editing: boolean;
  onEdit: () => void;
  onChoose: (alternate: boolean) => void;
  pair: EnrichedPairing;
  oversight: Oversight;
  assumptions: WorkloadAssumptions;
  onReceipt: () => void;
}

function ReportPage({
  accessFirst,
  showNote,
}: {
  accessFirst: boolean;
  showNote: (id: number) => void;
}) {
  const sections = reportSections(accessFirst);
  const [selectedTheme, setSelectedTheme] = useState(sections[0].theme);
  const selected =
    sections.find((section) => section.theme === selectedTheme) ?? sections[0];
  const note = selected.notes[0];
  return (
    <div className="field-report">
      <h4>Open studio field report</h4>
      <div
        className="report-findings"
        role="group"
        aria-label="Explore findings by theme"
      >
        {sections.map(({ theme, notes }) => (
          <button
            key={theme}
            aria-pressed={selectedTheme === theme}
            onClick={() => setSelectedTheme(theme)}
          >
            <span>{theme}</span>
            <i>
              <b
                style={{
                  width: (100 * notes.length) / researchNotes.length + '%',
                }}
              />
            </i>
            <strong>{notes.length}</strong>
          </button>
        ))}
      </div>
      <p className="report-lead">{selected.takeaway}</p>
      <blockquote>
        “{note.text}”{' '}
        <button onClick={() => showNote(note.id)}>
          Note {note.id} <ArrowUpRight size={11} />
        </button>
      </blockquote>
      <p className="report-denominator">
        {researchNotes.length} sample notes · one theme per note
      </p>
    </div>
  );
}

export function PracticeOutput({
  task,
  ready,
  alternate,
  editing,
  onEdit,
  onChoose,
  pair,
  oversight,
  assumptions,
  onReceipt,
}: OutputProps) {
  const [tab, setTab] = useState<'result' | 'source'>('result');
  const [noteId, setNoteId] = useState<number | null>(null);
  const [fileIndex, setFileIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const listing = listings[fileIndex];
  const note = researchNotes.find((n) => n.id === noteId);
  const format =
    task.id === 'website' ? 'HTML' : task.id === 'report' ? 'Markdown' : 'ZIP';
  const choice = task.choices[Number(alternate)];

  function selectVariation(next: boolean) {
    onChoose(next);
    setTab('result');
    setNotice('');
    setManualCopy(false);
  }
  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(
        handoffBrief(task.id, alternate, pair, oversight, assumptions),
      );
      setManualCopy(false);
      setNotice('Handoff brief copied.');
      onReceipt();
    } catch {
      setManualCopy(true);
      setNotice('Select the handoff brief to copy it.');
    }
  }
  async function download() {
    try {
      await downloadSample(task.id, alternate);
      setNotice(task.file + ' downloaded.');
      onReceipt();
    } catch {
      setNotice('Download failed. Try again.');
    }
  }

  return (
    <section tabIndex={-1} className="sample-tray" aria-label="Work sample">
      <header className="sample-bar">
        <span className="sample-filename">
          <FileText size={15} />
          {task.file}
        </span>
        <div className="sample-tabs" role="group" aria-label="Work sample view">
          <button
            aria-pressed={tab === 'result'}
            onClick={() => setTab('result')}
          >
            {ready ? 'Result' : 'Preview'}
          </button>
          <button
            aria-pressed={tab === 'source'}
            onClick={() => {
              setNoteId(null);
              setTab('source');
            }}
          >
            Source
          </button>
        </div>
      </header>
      <div className={'sample-sheet sample-' + task.id} data-view={tab}>
        {task.id === 'cleanup' ? (
          <div className="listing-sheet">
            <label>
              Sample file{' '}
              <select
                aria-label="Choose a sample file"
                value={fileIndex}
                onChange={(e) => setFileIndex(Number(e.target.value))}
              >
                {listings.map((f, i) => (
                  <option key={f.filename} value={i}>
                    {f.filename}
                  </option>
                ))}
              </select>
            </label>
            <pre
              aria-label={tab === 'source' ? 'Original JSON' : 'Revised JSON'}
            >
              <code>
                {tab === 'source'
                  ? listing.source
                  : formatListing(listing.source, alternate).trimEnd()}
              </code>
            </pre>
            <p>
              {tab === 'source'
                ? 'One of 20 original listings.'
                : alternate
                  ? '20 files formatted · room_label renamed to room.'
                  : '20 files formatted · field names preserved.'}
            </p>
          </div>
        ) : tab === 'source' ? (
          <div className="source-sheet">
            <h4>
              {task.id === 'website'
                ? 'The owner’s note'
                : note
                  ? 'Source note ' + note.id
                  : 'The field notebook'}
            </h4>
            {note ? (
              <>
                <blockquote>{note.text}</blockquote>
                <small>Filed under {note.theme}</small>
                <button className="all-notes" onClick={() => setNoteId(null)}>
                  Read all {researchNotes.length} notes
                </button>
              </>
            ) : (
              <pre tabIndex={0} aria-label="Sample source material">
                {sourceNotebook(task.id)}
              </pre>
            )}
          </div>
        ) : task.id === 'website' ? (
          <article
            className="bakery-page"
            aria-label="Sample bakery website"
            dangerouslySetInnerHTML={{ __html: bakeryContent(alternate) }}
          />
        ) : (
          <ReportPage
            key={choice}
            accessFirst={alternate}
            showNote={(id) => {
              setNoteId(id);
              setTab('source');
            }}
          />
        )}
      </div>
      <div className="sample-decision">
        <button
          className="decision-open"
          aria-expanded={editing}
          aria-controls="practice-decision"
          onClick={onEdit}
        >
          <PencilLine size={14} />
          Change one detail <span>{choice}</span>
        </button>
        {editing && (
          <fieldset id="practice-decision">
            <legend>{task.question}</legend>
            <div className="decision-options">
              {task.choices.map((option, index) => (
                <button
                  key={option}
                  aria-pressed={alternate === Boolean(index)}
                  onClick={() => selectVariation(Boolean(index))}
                >
                  {alternate === Boolean(index) && <Check size={12} />}
                  {option}
                </button>
              ))}
              {alternate && (
                <button
                  className="decision-undo"
                  onClick={() => selectVariation(false)}
                >
                  <Undo2 size={12} />
                  Undo
                </button>
              )}
            </div>
          </fieldset>
        )}
      </div>
      <footer className="sample-actions">
        <button onClick={download}>
          <Download size={14} />
          Download {format}
        </button>
        <button onClick={copyBrief}>
          <Copy size={13} />
          Copy handoff brief
        </button>
      </footer>
      {notice && (
        <p className="output-notice" role="status">
          {notice}
        </p>
      )}
      {manualCopy && (
        <textarea
          className="manual-copy"
          aria-label="Handoff brief to copy"
          readOnly
          onFocus={(e) => e.currentTarget.select()}
          value={handoffBrief(task.id, alternate, pair, oversight, assumptions)}
        />
      )}
    </section>
  );
}
