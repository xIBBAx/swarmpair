import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Minus, Plus, X } from 'lucide-react';
import { TerminalStudio } from './TerminalStudio';
import '../studio.css';

export function PairingLabHero(workload: {
  mainShare: number;
  hasHelper: boolean;
}) {
  const [example, setExample] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const casePanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!example || !casePanel.current) return;
    const { top, bottom } = casePanel.current.getBoundingClientRect();
    if (bottom > window.innerHeight && top > window.innerHeight * 0.55) {
      casePanel.current.scrollIntoView({
        block: 'nearest',
        behavior: 'instant',
      });
    }
  }, [example]);
  function closeExample() {
    setExample(false);
    trigger.current?.focus();
  }
  return (
    <>
      <section className="lab-hero" aria-labelledby="lab-title">
        <div className="hero-copy">
          <h1 id="lab-title">
            Pair your
            <br />
            coding models.
          </h1>
          <p>
            Choose a main AI to plan and a helper to build. Compare what each
            does and what they cost together.
          </p>
          <div className="hero-links">
            <a href="#workbench" className="action hero-action">
              Build a pair <ArrowDown size={16} />
            </a>
            <button
              className="story-toggle"
              ref={trigger}
              aria-expanded={example}
              aria-controls="handoff-example"
              onClick={() => setExample(!example)}
            >
              {example ? <Minus size={15} /> : <Plus size={15} />} See a handoff
            </button>
          </div>
        </div>
        <TerminalStudio {...workload} />
      </section>
      <section
        ref={casePanel}
        id="handoff-example"
        className="field-example"
        hidden={!example}
        aria-labelledby="case-title"
      >
        {example && (
          <>
            <figure className="cutaway-view">
              <img
                src="/models/cutaway.webp"
                width="1248"
                height="832"
                alt="The two terminal housings lifted to reveal their circuits."
              />
            </figure>
            <div className="case-copy">
              <h2 id="case-title">One change to a CSV importer</h2>
              <ol className="handoff-steps">
                <li>
                  <strong>Plan</strong>
                  <span>The main AI defines how empty rows should behave.</span>
                </li>
                <li>
                  <strong>Build</strong>
                  <span>
                    The helper edits the parser and adds tests for the edge
                    cases.
                  </span>
                </li>
                <li>
                  <strong>Review</strong>
                  <span>The main AI checks the diff and the test results.</span>
                </li>
              </ol>
            </div>
            <button
              aria-label="Close handoff example"
              className="case-close"
              onClick={closeExample}
            >
              <X size={17} />
            </button>
          </>
        )}
      </section>
    </>
  );
}
