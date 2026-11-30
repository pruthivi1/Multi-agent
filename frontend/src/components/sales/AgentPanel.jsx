import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Gauge, MessageSquare, PhoneCall, Search, Shield } from 'lucide-react';
import CallPrep from './CallPrep';
import FitScore from './FitScore';
import FollowUpModal from './FollowUpModal';
import Negotiation from './Negotiation';
import ResearchBrief from './ResearchBrief';
import RunDetails from './RunDetails';
import { useAgentRun } from './useAgentRun';
import { salesService } from '../../services/salesService';

// The agent judges fit and writes proposals from these, so say when they are missing.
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
            company.price_ranges_inr?.min == null && company.price_ranges_inr?.max == null && 'price range',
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

/** The CRO agent on a lead: its actions, run status, fit score, call prep and research brief. */
export default function AgentPanel({ lead, onStarted, onFinished }) {
  const runOf = (field, start) => ({
    task: lead[field],
    start: () => start(lead.id),
    onStarted: (task) => onStarted(field, task),
    onFinished,
  });
  const research = useAgentRun(runOf('latest_research_task', salesService.startResearch));
  const score = useAgentRun(runOf('latest_score_task', salesService.startScore));
  const prep = useAgentRun(runOf('latest_call_prep_task', salesService.startCallPrep));
  const proposal = useAgentRun(runOf('latest_proposal_task', salesService.startProposal));
  const followUp = useAgentRun({
    task: lead.latest_follow_up_task,
    start: (instruction) => salesService.startFollowUp(lead.id, instruction),
    onStarted: (task) => onStarted('latest_follow_up_task', task),
    onFinished,
  });
  const negotiate = useAgentRun(runOf('latest_objections_task', salesService.startObjections));
  const [askingFollowUp, setAskingFollowUp] = useState(false);
  const waitingEmail = lead.emails.find((e) => e.status === 'draft');
  const missing = useMissingCompanyDetails();
  const brief = lead.latest_research;
  const newest = lead.proposals[0];

  const runs = [
    {
      run: research,
      name: 'research run',
      doing: 'The CRO agent is reading sources and writing the brief.',
      details: lead.latest_research_task,
    },
    { run: score, name: 'scoring run', doing: 'Scoring the fit from what you already have.', details: lead.latest_score_task },
    { run: prep, name: 'call prep', doing: 'Preparing questions for your call.', details: lead.latest_call_prep_task },
    {
      run: proposal,
      name: 'proposal draft',
      doing: 'Drafting a proposal from your notes and calls.',
      details: lead.latest_proposal_task,
    },
    { run: followUp, name: 'follow-up draft', doing: 'Writing a follow-up email.', details: lead.latest_follow_up_task },
    {
      run: negotiate,
      name: 'negotiation help',
      doing: 'Working out likely objections and answers.',
      details: lead.latest_objections_task,
    },
  ];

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
        <button type="button" className="sales-btn" onClick={prep.run} disabled={prep.busy}>
          <PhoneCall size={14} /> {prep.running ? 'Preparing…' : lead.latest_call_prep ? 'Prep call again' : 'Prep call'}
        </button>
        <button
          type="button"
          className="sales-btn"
          onClick={proposal.run}
          disabled={proposal.busy}
          title="The draft goes to Approvals. Nothing is sent."
        >
          <FileText size={14} /> {proposal.running ? 'Drafting…' : newest ? 'Draft new version' : 'Draft proposal'}
        </button>
        <button
          type="button"
          className="sales-btn"
          disabled={followUp.busy}
          onClick={() => setAskingFollowUp(true)}
          title="The draft goes to Approvals. Nothing is sent."
        >
          <MessageSquare size={14} /> {followUp.running ? 'Writing…' : 'Draft follow-up'}
        </button>
        <button
          type="button"
          className="sales-btn"
          disabled={negotiate.busy}
          onClick={() => negotiate.run()}
          title="Likely objections on price, team size and timeline, with answers"
        >
          <Shield size={14} /> {negotiate.running ? 'Thinking…' : 'Negotiation help'}
        </button>
      </div>

      {missing.length > 0 && (
        <p className="sales-warning">
          Not set: {missing.join(', ')}. The agent needs these to score leads and write proposals.{' '}
          <Link to="/settings?tab=company">Add company details</Link>
        </p>
      )}

      <div aria-live="polite">
        {runs.map(({ run, name, doing }) => (
          <div key={name}>
            {run.running && (
              <p className="sales-info">
                {doing} A local model can take a few minutes; you can leave this page and come back.
              </p>
            )}
            {run.pollError && <p className="sales-error">{run.pollError} Still trying…</p>}
            {run.startError && <p className="sales-error">{run.startError}</p>}
            {run.failure && (
              <p className="sales-error">
                <strong>The last {name} failed.</strong> {run.failure}
              </p>
            )}
          </div>
        ))}
        {!proposal.running && newest?.status === 'draft' && (
          <p className="sales-info">
            Proposal version {newest.version} is waiting for you.{' '}
            <Link to={`/sales/proposals/${newest.id}`}>Review the draft</Link>
          </p>
        )}
        {!followUp.running && waitingEmail && (
          <p className="sales-info">
            A follow-up email is waiting for you. <Link to={`/sales/emails/${waitingEmail.id}`}>Review the email</Link>
          </p>
        )}
      </div>

      {lead.fit && <FitScore fit={lead.fit} />}
      {lead.latest_call_prep && <CallPrep prep={lead.latest_call_prep} />}
      {lead.latest_negotiation && (
        <Negotiation key={lead.latest_negotiation.created_at} leadId={lead.id} negotiation={lead.latest_negotiation} />
      )}

      {brief ? (
        <ResearchBrief brief={brief} />
      ) : (
        !research.running && <p className="sales-muted">No research brief yet.</p>
      )}

      {runs.map(({ name, details }) => (
        <RunDetails key={name} task={details} title={`What the last ${name} did`} />
      ))}

      {askingFollowUp && (
        <FollowUpModal
          company={lead.company_name}
          onClose={() => setAskingFollowUp(false)}
          onConfirm={(instruction) => {
            setAskingFollowUp(false);
            followUp.run(instruction);
          }}
        />
      )}
    </section>
  );
}
