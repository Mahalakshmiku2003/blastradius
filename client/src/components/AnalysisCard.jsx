import { Badge } from './ui';

function AnalysisCard({ analysis }) {
  const { targetFile, risk, ai, source, createdAt } = analysis;
  const sourceLabel = source === 'llm' ? 'AI generated' : 'Fallback (rule-based)';

  return (
    <article className="analysis-card">
      <div className="analysis-card-header">
        <div>
          <code className="analysis-target">{targetFile}</code>
          {createdAt && (
            <span className="analysis-date"> · {new Date(createdAt).toLocaleString()}</span>
          )}
        </div>
        <div className="analysis-badges">
          <Badge variant={risk}>{risk}</Badge>
          <Badge variant={source === 'llm' ? 'accent' : 'neutral'}>{sourceLabel}</Badge>
        </div>
      </div>

      <p className="analysis-summary">{ai?.summary}</p>

      {ai?.affectedAreas?.length > 0 && (
        <div className="analysis-section">
          <h4>Affected Areas</h4>
          <ul>
            {ai.affectedAreas.map((area, idx) => (
              <li key={`${area.file}-${idx}`}>
                <code>{area.file}</code> — {area.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {ai?.testsToRun?.length > 0 && (
        <div className="analysis-section">
          <h4>Tests to Run</h4>
          <ul>
            {ai.testsToRun.map((test, idx) => (
              <li key={idx}>{test}</li>
            ))}
          </ul>
        </div>
      )}

      {ai?.suggestions?.length > 0 && (
        <div className="analysis-section">
          <h4>Suggestions</h4>
          <ul>
            {ai.suggestions.map((suggestion, idx) => (
              <li key={idx}>{suggestion}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export default AnalysisCard;
