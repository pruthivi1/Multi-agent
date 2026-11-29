import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Gauge, MessageSquare, PhoneCall, Search } from 'lucide-react';
import FitScore from './FitScore';
import ResearchBrief from './ResearchBrief';
import RunDetails from './RunDetails';
import { useAgentRun } from './useAgentRun';
import { salesService } from '../../services/salesService';

const LATER = [
  { label: 'Prep call', week: 4, icon: PhoneCall },
  { label: 'Draft proposal', week: 4, icon: FileText },
  { label: 'Draft follow-up', week: 5, icon: MessageSquare },
];

// The agent judges fit against these, so say when they are missing.
function useMissingCompanyDetails() {
  const [missing, setMissing] = useState([]);
  useEffect(() => {
    let stopped = false;
    salesService.getCompany().then(
      (company) => {
        if (stopped) return;
        setMissing(
          [
            !company.services?.length && 'services',
            !company.ideal_client_profile?.trim() && 'ideal client profile',
          ].filter(Boolean),
        );
      },
      () => {}, // the page already reports an unreachable backend
    );
    return () => {
      stopped = true;
    };
  }, []);
  return missing;
}

/** Research and scoring: buttons, run status, the fit score and the latest brief. */
export default function ResearchPanel({ lead, onStarted, onFinished }) {
  const research = useAgentRun({
    task: lead.latest_research_task,
    start: () => salesService.startResearch(lead.id),
    onStarted: (task) => onStarted('latest_research_task', task),
    onFinished,
  });
  const score = useAgentRun({
    task: lead.latest_score_task,
    start: () => salesService.startScore(lead.id),
    onStarted: (task) => onStarted('latest_score_task', task),
    onFinished,
  });
  const missing = useMissingCompanyDetails();
  const brief = lead.latest_research;

  return (
    <section className="dashboard-card">
      <div className="action-row">
        <button type="button" className="ai-action-btn sales-primary" onClick={research.run} disabled={research.busy}>
          <Search size={15} /> {research.running ? 'Researching…' : brief ? 'Research again' : 'Research'}
        </button>
        <button
          type="button"
          className="sales-btn"
          onClick={score.run}
          disabled={score.busy || research.running}
          title="Score the fit from your notes, calls and the last brief, without searching the web"
        >
          <Gauge size={14} /> {score.running ? 'Scoring…' : lead.fit ? 'Re-score fit' : 'Score fit'}
        </button>
        {LATER.map(({ label, week, icon: Icon }) => (
          <button key={label} type="button" className="sales-btn" disabled title={`Coming in week ${week}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {missing.length > 0 && (
        <p className="sales-warning">
          Your {missing.join(' and ')} {missing.length > 1 ? 'are' : 'is'} not set, so fit scores are guesswork.{' '}
          <Link to="/settings?tab=company">Add company details</Link>
        </p>
      )}

      <div aria-live="polite">
        {research.running && (
          <p className="sales-info">
            The CRO agent is reading sources and writing the brief. A local model can take a few minutes; you can leave
            this page and come back.
          </p>
        )}
        {score.running && <p className="sales-info">Scoring the fit from what you already have…</p>}
        {[research, score].map((run, i) => (
          <div key={i}>
            {run.pollError && <p className="sales-error">{run.pollError} Still trying…</p>}
            {run.startError && <p className="sales-error">{run.startError}</p>}
            {run.failure && (
              <p className="sales-error">
                <strong>The last {i === 0 ? 'research run' : 'scoring run'} failed.</strong> {run.failure}
              </p>
            )}
          </div>
        ))}
      </div>

      {lead.fit && <FitScore fit={lead.fit} />}

      {brief ? (
        <ResearchBrief brief={brief} />
      ) : (
        !research.running && <p className="sales-muted">No research brief yet.</p>
      )}

      <RunDetails task={lead.latest_research_task} title="What the last research run did" />
      <RunDetails task={lead.latest_score_task} title="What the last scoring run did" />
    </section>
  );
}
