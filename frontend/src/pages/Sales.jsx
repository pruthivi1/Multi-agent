import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Plus, Search } from 'lucide-react';
import LeadCard from '../components/sales/LeadCard';
import LeadFormModal from '../components/sales/LeadFormModal';
import CloseDealModal from '../components/sales/CloseDealModal';
import { STAGES, errorText, formatINR, isClosed, stageLabel } from '../components/sales/salesUtils';
import { useApp } from '../context/AppContext';
import { useSales } from '../context/salesContext';
import { salesService } from '../services/salesService';
import '../components/sales/sales.css';

export default function Sales() {
  const [leads, setLeads] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [closing, setClosing] = useState(null); // { lead, outcome } waiting for a reason
  const [dropStage, setDropStage] = useState(null);
  const [checking, setChecking] = useState(false);
  const { summary, refreshSummary } = useSales();
  const { addToast } = useApp();
  const navigate = useNavigate();

  const load = useCallback(
    () =>
      salesService.listLeads().then(
        (data) => {
          setLeads(data);
          setError('');
        },
        (e) => setError(errorText(e)),
      ),
    [],
  );

  const reload = useCallback(() => {
    load();
    refreshSummary();
  }, [load, refreshSummary]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Show the move at once; reload() puts the card back if the server refuses.
  const apply = (lead, stage, request, message) => {
    setLeads((list) => list.map((l) => (l.id === lead.id ? { ...l, stage } : l)));
    request()
      .then(
        (result) => addToast(result?.review_note ?? message, result?.review_note ? 'warning' : 'success'),
        (e) => addToast(errorText(e), 'warning'),
      )
      .finally(reload);
  };

  const move = (lead, stage) => {
    if (stage === lead.stage) return;
    if (isClosed(stage) && !isClosed(lead.stage)) {
      setClosing({ lead, outcome: stage });
      return;
    }
    apply(lead, stage, () => salesService.updateLead(lead.id, { stage }),
      `${lead.company_name} moved to ${stageLabel(stage)}`);
  };

  const draftFollowUps = () => {
    setChecking(true);
    salesService
      .checkFollowUps()
      .then(
        ({ queued, remaining, already_handled: handled, limit_reached: limit }) => {
          if (queued) {
            const more = remaining ? ` ${remaining} more can be drafted after these.` : '';
            addToast(`Drafting ${queued} follow-up${queued > 1 ? 's' : ''}. They will appear in Approvals.${more}`, 'success');
          } else if (limit) {
            addToast("Today's agent run limit is reached.", 'warning');
          } else {
            addToast(handled ? 'No new draft: leads that need contact already have one.' : 'No lead needs a follow-up.', 'info');
          }
        },
        (e) => addToast(errorText(e), 'warning'),
      )
      .finally(() => setChecking(false));
  };

  const metrics = summary?.proposal_metrics;

  const drop = (stage) => (e) => {
    e.preventDefault();
    setDropStage(null);
    const id = Number(e.dataTransfer.getData('text/plain'));
    const lead = leads.find((l) => l.id === id);
    if (lead) move(lead, stage);
  };

  const search = query.trim().toLowerCase();
  const visible = (leads ?? []).filter((l) =>
    `${l.company_name} ${l.contact_name ?? ''}`.toLowerCase().includes(search),
  );

  return (
    <div className="page-container">
      <div className="sales-header">
        <div>
          <h1>Sales Pipeline</h1>
          <p>
            {summary
              ? `${formatINR(summary.open_pipeline_value_inr)} open across ${summary.open_leads} leads · ${summary.stale_leads} need follow-up` +
                (summary.due_reminders ? ` · ${summary.due_reminders} reminder${summary.due_reminders > 1 ? 's' : ''} due` : '')
              : 'Drag a card, or use its menu, to move a lead to another stage'}
          </p>
          {summary?.won_count + summary?.lost_count > 0 && (
            <p>
              Won {summary.won_count} of {summary.stages.reduce((total, s) => total + s.count, 0)} leads
              {summary.lost_count > 0 &&
                ` · Lost deals with an approved review: ${summary.lost_reviewed} of ${summary.lost_count}`}
            </p>
          )}
          {(metrics?.sent_after_call > 0 || metrics?.approved > 0) && (
            <p>
              {metrics.sent_after_call > 0 &&
                `Proposals sent within 24 hours of a call: ${metrics.sent_within_24h} of ${metrics.sent_after_call}`}
              {metrics.sent_after_call > 0 && metrics.approved > 0 && ' · '}
              {metrics.approved > 0 &&
                `Approved without major edits: ${metrics.approved_with_few_edits} of ${metrics.approved}`}
            </p>
          )}
        </div>
        <div className="sales-header-actions">
          <label className="sales-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search company or contact"
              aria-label="Search leads"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="sales-btn"
            onClick={draftFollowUps}
            disabled={checking}
            title="Draft emails for the leads that need contact most. Nothing is sent."
          >
            <MessageSquare size={14} /> Draft follow-ups
          </button>
          <button type="button" className="ai-action-btn sales-primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add lead
          </button>
        </div>
      </div>

      {error && (
        <div className="sales-error sales-banner" role="alert">
          <span>{error}</span>
          <button type="button" className="sales-btn" onClick={reload}>Try again</button>
        </div>
      )}
      {!leads && !error && <p className="sales-muted">Loading leads…</p>}

      {leads && (
        <div className="kanban">
          {STAGES.map((stage) => {
            const cards = visible.filter((l) => l.stage === stage.id);
            const total = cards.reduce((sum, l) => sum + (l.deal_value_inr ?? 0), 0);
            return (
              <section
                key={stage.id}
                className={`kanban-column${dropStage === stage.id ? ' drop-target' : ''}`}
                style={{ borderTopColor: stage.color }}
                aria-label={stage.label}
                // The HTML spec wants both events cancelled before an element accepts a drop.
                onDragEnter={(e) => e.preventDefault()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropStage(stage.id);
                }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDropStage(null)}
                onDrop={drop(stage.id)}
              >
                <header className="kanban-column-header">
                  <h2>{stage.label} <span>{cards.length}</span></h2>
                  <small>{formatINR(total)}</small>
                </header>
                {cards.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} onMove={move} />
                ))}
                {cards.length === 0 && <p className="kanban-empty">{search ? 'No match' : 'No leads'}</p>}
              </section>
            );
          })}
        </div>
      )}

      {adding && (
        <LeadFormModal
          onClose={() => setAdding(false)}
          onSaved={(lead) => {
            setAdding(false);
            refreshSummary();
            addToast(`${lead.company_name} added`, 'success');
            navigate(`/sales/leads/${lead.id}`);
          }}
        />
      )}
      {closing && (
        <CloseDealModal
          companyName={closing.lead.company_name}
          outcome={closing.outcome}
          onClose={() => setClosing(null)}
          onConfirm={(reason) => {
            const { lead, outcome } = closing;
            setClosing(null);
            apply(lead, outcome, () => salesService.closeLead(lead.id, { outcome, reason }),
              `${lead.company_name} marked ${outcome}. A deal review is being written.`);
          }}
        />
      )}
    </div>
  );
}
