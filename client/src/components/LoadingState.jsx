export default function LoadingState({ steps }) {
  const defaultMessage = 'Analyzing market data…';

  return (
    <div className="w-full max-w-xl mx-auto mt-10 animate-fade-in" id="loading-state">
      {/* Spinner */}
      <div className="flex flex-col items-center gap-4 mb-6">
        <div className="spinner" role="status" aria-label="Loading" />
        <p className="text-surface-500 font-medium animate-pulse-soft">
          {steps.length > 0 ? steps[steps.length - 1].message || defaultMessage : defaultMessage}
        </p>
      </div>

      {/* Step progress */}
      {steps.length > 0 && (
        <div className="space-y-2">
          {steps.map((step, i) => (
            <div
              key={step.step || i}
              className="flex items-center gap-3 px-4 py-2.5 bg-white rounded-lg border border-surface-200 shadow-card animate-slide-up"
            >
              <StepIcon status={step.status} />
              <span className="text-sm text-surface-700 flex-1">
                {step.step}
              </span>
              {step.status === 'running' && (
                <span className="text-xs text-brand-600 font-medium animate-pulse-soft">
                  In progress
                </span>
              )}
              {step.status === 'completed' && (
                <span className="text-xs text-success font-medium">Done</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StepIcon({ status }) {
  if (status === 'completed') {
    return (
      <svg className="w-4 h-4 text-success flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    );
  }
  if (status === 'running') {
    return (
      <span className="w-4 h-4 flex-shrink-0">
        <span className="block w-3.5 h-3.5 border-2 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </span>
    );
  }
  return (
    <span className="w-4 h-4 rounded-full bg-surface-200 flex-shrink-0" />
  );
}
