import { useState, useRef, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { sendChatMessage } from '../api.js';

export default function ResultPage({ query, verdict, steps, onNewAnalysis, sessionId }) {
  const [chatInput, setChatInput]   = useState('');
  const [isTyping, setIsTyping]     = useState(false);
  const [messages, setMessages]     = useState([
    { role: 'user', text: 'What are the specific risks?' },
    { role: 'ai', text: 'Based on the analysis, key risks include regulatory headwinds and macroeconomic headwinds. These are modeled as one-time impacts unlikely to impair long-term growth.' },
  ]);
  const chatEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  const prevMessagesLength = useRef(messages.length);

  // Scroll to TOP when the result page first mounts
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Only scroll to chat bottom when a NEW message is added
  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    prevMessagesLength.current = messages.length;
  }, [messages.length]);

  // Also scroll when AI is typing
  useEffect(() => {
    if (isTyping) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isTyping]);

  // Derive display values from verdict or defaults
  const ticker      = verdict?.companyInfo?.ticker || query?.toUpperCase() || '—';
  const companyName = verdict?.companyInfo?.name   || query || '—';
  const signal      = verdict?.verdict?.verdict    || 'INVEST';
  const confidence  = verdict?.verdict?.confidence != null ? `${verdict.verdict.confidence}%` : '—';
  const price       = verdict?.financialData?.currentPrice ? `$${verdict.financialData.currentPrice}` : '—';
  const summary     = verdict?.verdict?.summary    || 'AI analysis complete.';
  const pros        = verdict?.riskAssessment?.pros || [];
  const risks       = verdict?.riskAssessment?.risks || verdict?.verdict?.risks || [];
  const metrics     = verdict?.financialData || {};
  
  // New Meta fields
  const ceo = verdict?.verdict?.ceo || '—';
  const founded = verdict?.verdict?.founded || '—';
  const headquarters = verdict?.verdict?.headquarters || '—';
  const niche = verdict?.verdict?.niche || '—';

  const isInvest = signal?.toUpperCase() !== 'AVOID' && signal?.toUpperCase() !== 'PASS' && signal?.toUpperCase() !== 'SELL';

  const signalColor = isInvest ? 'text-primary-fixed-dim' : 'text-signal-red';
  const signalBg    = isInvest ? 'bg-primary-fixed-dim'   : 'bg-signal-red';
  const signalBorder= isInvest ? 'border-primary-fixed-dim' : 'border-signal-red';

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isTyping) return;
    
    const userMsg = chatInput.trim();
    setMessages((m) => [...m, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsTyping(true);

    if (!sessionId) {
      setTimeout(() => {
        setMessages((m) => [
          ...m,
          { role: 'ai', text: `(Mock Mode - No Session ID found). I am an AI Analyst answering your question about "${userMsg}".` }
        ]);
        setIsTyping(false);
      }, 1000);
      return;
    }

    try {
      abortControllerRef.current = new AbortController();
      const data = await sendChatMessage(sessionId, userMsg, abortControllerRef.current.signal);
      setMessages((m) => [...m, { role: 'ai', text: data.reply }]);
    } catch (err) {
      if (err.name === 'AbortError') {
        setMessages((m) => [
          ...m,
          { role: 'ai', text: 'Generation stopped.' }
        ]);
      } else {
        setMessages((m) => [
          ...m,
          { role: 'ai', text: `Sorry, I encountered an error: ${err.message}` }
        ]);
      }
    } finally {
      setIsTyping(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-gutter space-y-6 bg-surface">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-container-max mx-auto mt-4">
        
        {/* Left Column (col-span-8) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Top Panel: Ticker, Info & Decision */}
          <div className={`bg-surface-elevated border ${signalBorder} rounded p-6 shadow-[0_0_20px_rgba(0,225,171,0.05)]`}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="font-headline-xl text-headline-xl text-on-surface mb-1">{ticker}</h1>
                <p className="font-body-base text-body-base text-on-surface-variant">{companyName}</p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 mt-6">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-primary-fixed-dim uppercase tracking-wider mb-1">CEO</span>
                    <span className="font-data-mono text-sm text-primary-fixed-dim font-bold">{ceo}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Founded</span>
                    <span className="font-data-mono text-sm text-on-surface">{founded}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Headquarters</span>
                    <span className="font-data-mono text-sm text-on-surface">{headquarters}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Sector</span>
                    <span className="font-data-mono text-sm text-on-surface">{niche}</span>
                  </div>
                </div>
              </div>
              <div className={`${signalBg} text-terminal-black px-6 py-2 rounded font-decision-signal text-decision-signal flex items-center gap-2 shadow-[0_0_10px_rgba(0,225,171,0.2)]`}>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {isInvest ? 'check_circle' : 'cancel'}
                </span>
                {signal}
              </div>
            </div>
            
            {/* Reasoning Summary */}
            <div className={`border-l-2 ${signalBorder} pl-4 mt-6`}>
              <h3 className={`font-label-caps text-label-caps ${signalColor} mb-2 uppercase`}>AI Agent Reasoning</h3>
              <p className="font-body-base text-body-base text-on-surface leading-relaxed">
                {summary}
              </p>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="flex flex-col gap-3">
            {/* Primary Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-surface-elevated border border-outline-variant p-4 flex flex-col items-start rounded relative group">
                <div className="absolute inset-0 bg-primary-fixed-dim opacity-0 group-hover:opacity-5 transition-opacity rounded"></div>
                <span className="font-label-caps text-label-caps text-on-surface-variant mb-2">Current Price</span>
                <span className="font-data-mono text-data-mono text-on-surface text-lg">{price}</span>
              </div>
              <div className="bg-surface-elevated border border-outline-variant p-4 flex flex-col items-start rounded relative group">
                <div className="absolute inset-0 bg-primary-fixed-dim opacity-0 group-hover:opacity-5 transition-opacity rounded"></div>
                <span className="font-label-caps text-label-caps text-on-surface-variant mb-2">Target Price</span>
                <span className={`font-data-mono text-data-mono ${signalColor} text-[15px]`}>
                  {verdict?.verdict?.targetPrice || (metrics.targetPrice ? `$${metrics.targetPrice}` : `$${(isInvest ? (parseFloat(price.replace('$','')) * 1.1) : (parseFloat(price.replace('$','')) * 0.9)).toFixed(2)}`)}
                </span>
              </div>
              <div className="bg-surface-elevated border border-outline-variant p-4 flex flex-col items-start rounded relative group">
                <div className="absolute inset-0 bg-primary-fixed-dim opacity-0 group-hover:opacity-5 transition-opacity rounded"></div>
                <span className="font-label-caps text-label-caps text-on-surface-variant mb-2">Market Cap</span>
                <span className="font-data-mono text-data-mono text-on-surface text-lg">{metrics.marketCap || '—'}</span>
              </div>
              <div className="bg-surface-elevated border border-outline-variant p-4 flex flex-col items-start rounded relative group">
                <div className="absolute inset-0 bg-primary-fixed-dim opacity-0 group-hover:opacity-5 transition-opacity rounded"></div>
                <span className="font-label-caps text-label-caps text-on-surface-variant mb-2">P/E Ratio</span>
                <span className="font-data-mono text-data-mono text-on-surface text-lg">{metrics.peRatio || '—'}</span>
              </div>
            </div>
            
            {/* Secondary Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-surface-elevated border border-outline-variant/30 p-3 flex flex-col items-start rounded">
                <span className="text-[9px] text-on-surface-variant/70 uppercase tracking-wider mb-1">52W High</span>
                <span className="font-data-mono text-[12px] text-on-surface-variant">${metrics.fiftyTwoWeekHigh || '—'}</span>
              </div>
              <div className="bg-surface-elevated border border-outline-variant/30 p-3 flex flex-col items-start rounded">
                <span className="text-[9px] text-on-surface-variant/70 uppercase tracking-wider mb-1">52W Low</span>
                <span className="font-data-mono text-[12px] text-on-surface-variant">${metrics.fiftyTwoWeekLow || '—'}</span>
              </div>
              <div className="bg-surface-elevated border border-outline-variant/30 p-3 flex flex-col items-start rounded">
                <span className="text-[9px] text-on-surface-variant/70 uppercase tracking-wider mb-1">Open</span>
                <span className="font-data-mono text-[12px] text-on-surface-variant">${metrics.open || '—'}</span>
              </div>
              <div className="bg-surface-elevated border border-outline-variant/30 p-3 flex flex-col items-start rounded">
                <span className="text-[9px] text-on-surface-variant/70 uppercase tracking-wider mb-1">Prev Close</span>
                <span className="font-data-mono text-[12px] text-on-surface-variant">${metrics.prevClose || '—'}</span>
              </div>
            </div>
          </div>



        </div>

        {/* Right Column: Agent Logs */}
        <div className="lg:col-span-4 bg-surface-elevated border border-outline-variant rounded p-6 flex flex-col h-full max-h-[calc(100vh-80px)] sticky top-6">
          <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-primary-fixed-dim animate-pulse">memory</span>
            Real-Time Agent Logs
          </h3>
          
          <div className="flex-1 overflow-y-auto space-y-0 relative before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-outline-variant before:to-transparent pr-2 custom-scrollbar">
            {steps && steps.length > 0 ? (
              steps.map((step, i) => {
                const isLast = i === steps.length - 1;
                const isError = step.status === 'failed';
                const borderColor = isLast || isError ? (isError ? 'border-signal-red' : 'border-primary-fixed-dim') : 'border-outline-variant group-hover:border-primary-fixed-dim';
                const bgColor = isLast || isError ? (isError ? 'bg-signal-red' : 'bg-primary-fixed-dim') : 'bg-outline-variant group-hover:bg-primary-fixed-dim';
                
                return (
                  <div key={i} className={`relative flex items-start gap-4 mb-6 group ${!isLast && !isError ? 'opacity-70 hover:opacity-100 transition-opacity' : ''}`}>
                    <div className={`absolute left-0 w-6 h-6 rounded-full bg-surface-elevated border flex items-center justify-center z-10 group-hover:scale-110 transition-transform ${borderColor}`}>
                      <div className={`w-2 h-2 rounded-full ${bgColor}`}></div>
                    </div>
                    <div className="pl-10">
                      <span className="font-data-mono text-[10px] text-on-surface-variant block mb-1">
                        [{step.step.toUpperCase()}]
                      </span>
                      <p className="font-body-sm text-body-sm text-on-surface">
                        {step.label || step.message || 'Task completed'}
                      </p>
                      {step.status === 'running' && (
                        <div className="flex items-center gap-2 mt-2">
                          <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
                            <div className="h-full bg-primary-fixed-dim w-[60%] animate-pulse"></div>
                          </div>
                          <span className="font-data-mono text-[10px] text-primary-fixed-dim">Running</span>
                        </div>
                      )}
                      {isError && (
                        <p className="font-data-mono text-[11px] text-signal-red mt-1 opacity-90">
                          Error: Step failed
                        </p>
                      )}
                      {(!isError && step.status !== 'running') && (
                        <p className="font-data-mono text-[11px] text-primary-fixed-dim mt-1 opacity-70">
                          Status: Verified
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="relative flex items-start gap-4 mb-6 group">
                <div className="absolute left-0 w-6 h-6 rounded-full bg-surface-elevated border border-primary-fixed-dim flex items-center justify-center z-10">
                  <div className="w-2 h-2 rounded-full bg-primary-fixed-dim"></div>
                </div>
                <div className="pl-10">
                  <span className="font-data-mono text-[10px] text-on-surface-variant block mb-1">SYSTEM</span>
                  <p className="font-body-sm text-body-sm text-on-surface">Analysis pipeline executed successfully.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Split Chart Area & Key Drivers (Full Width below grid) */}
        <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch mt-4">
          {/* Chart Area */}
          <div className="bg-surface-elevated border border-outline-variant rounded p-6 flex flex-col min-h-[300px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-label-caps text-label-caps text-on-surface-variant">Projected Trajectory</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-primary-fixed-dim"></div><span className="text-[10px] text-on-surface-variant">Historical</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full border border-primary-fixed-dim border-dashed"></div><span className="text-[10px] text-on-surface-variant">Projected</span></div>
              </div>
            </div>
            
            <div className="flex-1 w-full h-[250px] relative">
              {metrics.trajectoryData && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={metrics.trajectoryData.map((d, index, arr) => {
                      const result = { date: d.date };
                      if (d.type === 'historical') {
                        result.historicalPrice = d.price;
                        if (index === arr.length - 1 || arr[index + 1]?.type === 'projected') {
                          result.projectedPrice = d.price; // Connect the lines
                        }
                      } else {
                        result.projectedPrice = d.price;
                      }
                      return result;
                    })} 
                    margin={{ top: 5, right: 0, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#333539" vertical={false} />
                    <XAxis dataKey="date" stroke="#87909A" fontSize={10} tickLine={false} axisLine={false} dy={10} />
                    <YAxis stroke="#87909A" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#161B22', borderColor: '#333539', borderRadius: '4px', fontSize: '12px' }}
                      itemStyle={{ color: '#00e1ab' }}
                    />
                    <ReferenceLine x="Today" stroke="#87909A" strokeDasharray="3 3" label={{ position: 'top', value: 'Today', fill: '#87909A', fontSize: 10 }} />
                    <Line type="monotone" dataKey="historicalPrice" stroke={isInvest ? '#00e1ab' : '#EF4444'} strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="projectedPrice" stroke={isInvest ? '#00e1ab' : '#EF4444'} strokeWidth={2} dot={false} strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Key Drivers */}
          <div className="bg-surface-elevated border border-outline-variant rounded p-6 flex flex-col">
            <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-6 border-b border-outline-variant/30 pb-3">Key Drivers</h3>
            
            <div className="flex-1 flex flex-col gap-6">
              <div>
                <h4 className="text-primary-fixed-dim font-label-caps text-[11px] mb-3 flex items-center gap-2 tracking-wider">
                  <span className="material-symbols-outlined text-[14px]">trending_up</span> 
                  Positive Drivers
                </h4>
                <ul className="space-y-2">
                  {pros?.map((p, i) => (
                    <li key={i} className="text-body-sm text-on-surface-variant flex items-start gap-2">
                      <span className="text-primary-fixed-dim/50 mt-1">•</span> {p}
                    </li>
                  ))}
                  {(!pros || pros.length === 0) && <li className="text-body-sm text-on-surface-variant/50 italic">No significant positive drivers extracted.</li>}
                </ul>
              </div>
              
              <div className="border-t border-outline-variant/30 pt-6">
                <h4 className="text-signal-red font-label-caps text-[11px] mb-3 flex items-center gap-2 tracking-wider">
                  <span className="material-symbols-outlined text-[14px]">trending_down</span> 
                  Risk Factors
                </h4>
                <ul className="space-y-2">
                  {risks?.map((r, i) => (
                    <li key={i} className="text-body-sm text-on-surface-variant flex items-start gap-2">
                      <span className="text-signal-red/50 mt-1">•</span> {r}
                    </li>
                  ))}
                  {(!risks || risks.length === 0) && <li className="text-body-sm text-on-surface-variant/50 italic">No significant risks extracted.</li>}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Follow-up Questions Chat (Full Width below grid) */}
        <div className="lg:col-span-12 flex flex-col mt-4 bg-surface-elevated border border-outline-variant rounded p-8">
          <h3 className="font-label-caps text-label-caps text-on-surface-variant mb-6 flex items-center gap-2 pb-3 border-b border-outline-variant/30">
            <span className="material-symbols-outlined text-[16px] text-primary-fixed-dim">forum</span>
            Agent Chat
          </h3>
          
          <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-6 mb-6 px-4 md:px-12 lg:px-24 max-h-[300px] custom-scrollbar">
            {/* Default Welcome Message */}
            <div className="flex items-start gap-4 w-full pr-12 md:pr-24">
              <div className="w-8 h-8 rounded-full bg-primary-fixed-dim/20 text-primary-fixed-dim border border-primary-fixed-dim/30 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-sm">psychology</span>
              </div>
              <div className="flex-1 pt-1 font-body-base text-on-surface leading-relaxed min-w-0 break-words whitespace-pre-wrap">
                <span className="font-data-mono text-[10px] text-primary-fixed-dim uppercase tracking-wider block mb-1">AI Analyst</span>
                Hello! I'm the AI analyst that researched <strong>{companyName}</strong>. I've concluded a <strong>{signal}</strong> recommendation. What specific financial details or risks would you like to explore?
              </div>
            </div>
            
            {/* Chat Messages */}
            {messages.map((msg, i) => (
              <div key={i} className={`flex items-start gap-4 w-full ${msg.role === 'user' ? 'flex-row-reverse text-right pl-12 md:pl-24' : 'pr-12 md:pr-24'}`}>
                {msg.role === 'ai' ? (
                  <div className="w-8 h-8 rounded-full bg-primary-fixed-dim/20 text-primary-fixed-dim border border-primary-fixed-dim/30 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-sm">psychology</span>
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant/50 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-sm text-on-surface-variant">person</span>
                  </div>
                )}
                <div className="flex-1 pt-1 font-body-base text-on-surface leading-relaxed min-w-0 break-words whitespace-pre-wrap">
                  <span className={`font-data-mono text-[10px] uppercase tracking-wider block mb-1 ${msg.role === 'ai' ? 'text-primary-fixed-dim' : 'text-on-surface-variant'}`}>
                    {msg.role === 'ai' ? 'AI Analyst' : 'You'}
                  </span>
                  {msg.text}
                </div>
              </div>
            ))}
            
            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start gap-4 w-full pr-12 md:pr-24">
                <div className="w-8 h-8 rounded-full bg-primary-fixed-dim/20 text-primary-fixed-dim border border-primary-fixed-dim/30 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm animate-pulse">psychology</span>
                </div>
                <div className="flex-1 pt-1 font-body-base text-on-surface leading-relaxed min-w-0 break-words whitespace-pre-wrap">
                  <span className="font-data-mono text-[10px] text-primary-fixed-dim uppercase tracking-wider block mb-1">AI Analyst</span>
                  <div className="flex items-center gap-4 mt-2 h-[24px]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-primary-fixed-dim/70 animate-[bounce_1s_infinite] delay-0"></div>
                      <div className="w-2 h-2 rounded-full bg-primary-fixed-dim/70 animate-[bounce_1s_infinite] delay-150"></div>
                      <div className="w-2 h-2 rounded-full bg-primary-fixed-dim/70 animate-[bounce_1s_infinite] delay-300"></div>
                    </div>
                    <button 
                      onClick={handleStopGenerating}
                      className="ml-4 flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-signal-red transition-colors border border-outline-variant hover:border-signal-red/50 rounded-full px-3 py-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">stop_circle</span>
                      Stop Generating
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>
          
          <form onSubmit={handleSendMessage} className="flex gap-4 items-center border-t border-outline-variant/30 pt-6 px-4 md:px-12 lg:px-24">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={isTyping ? 'AI Analyst is typing...' : `Ask a follow-up question about ${ticker}...`}
              disabled={isTyping}
              className="flex-1 bg-transparent border-b border-outline-variant/50 rounded-none py-2 px-0 text-on-surface font-body-base focus:border-primary-fixed-dim focus:ring-0 focus:outline-none transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              className="p-2 text-primary-fixed-dim hover:text-primary-container transition-colors shrink-0 disabled:opacity-50"
              disabled={!chatInput.trim() || isTyping}
            >
              <span className="material-symbols-outlined text-[24px]">send</span>
            </button>
          </form>
        </div>



      </section>
    </div>
  );
}
