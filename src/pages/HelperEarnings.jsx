import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { BrandIcon, BrandVisual } from '../components/BrandVisual.jsx';
import HelperDashboardIcon from '../components/HelperDashboardIcon.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { registeredHelperId } from '../data/helperDashboard.js';
import { earningsAmount, earningsMoney, earningsPath, helperEarnings, validateWithdrawal, withdrawalMethods, withdrawalPath, withdrawalReceiptPath } from '../data/helperEarnings.js';
import { getHelperWithdrawals, saveHelperWithdrawal } from '../data/helperWithdrawals.js';
import { parseDate } from '../data/schedule.js';
import { uid } from '../data/workflow.js';
import '../styles/helper-earnings.css';

const periods = [['week', 'This week'], ['month', 'Last 30 days'], ['all', 'All time']];
const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const artwork = '/assets/helper-home/earnings-wallet.png';
const formatDay = day => parseDate(day) ? dates.format(parseDate(day)) : '';
const MotionLink = motion.create(Link);

function useWithdrawals(helperId) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    getHelperWithdrawals(helperId).then(items => {
      if (active) { setRecords(items); setError(false); }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [helperId, retry]);
  return { records, error, retry: () => { setError(false); setRetry(value => value + 1); } };
}

function EarningsChart({ chart, received, period, setPeriod }) {
  const max = Math.max(1, ...chart.map(bin => bin.amount));
  const reduced = useReducedMotion();
  return <section className="earnings-chart" aria-labelledby="earnings-chart-title">
    <div className="earnings-chart-heading"><div><h2 id="earnings-chart-title">Earnings activity</h2><p>{earningsMoney(received)} received</p></div>
      <select aria-label="Earnings period" value={period} onChange={event => setPeriod(event.target.value)}>
        {periods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
    <ul className="earnings-bars" aria-label="Received earnings by date">
      {chart.map(bin => <li key={bin.key} aria-label={`${bin.label}, ${earningsMoney(bin.amount)}`} title={`${bin.label} · ${earningsMoney(bin.amount)}`}>
        <span className="earnings-track" aria-hidden="true">
          <motion.span className={bin.amount ? 'has-earnings' : undefined} initial={false}
            animate={{ height: bin.amount ? `${Math.max(12, 100 * bin.amount / max)}%` : '3px' }} transition={{ duration: reduced ? 0 : .34 }} />
        </span>
        <span aria-hidden="true">{bin.label}</span>
      </li>)}
    </ul>
  </section>;
}

function EarningsTransactions({ activity }) {
  const [showAll, setShowAll] = useState(false);
  return <section aria-labelledby="earnings-history-title">
    <div className="earnings-section-title"><h2 id="earnings-history-title">Transactions</h2>
      {activity.length > 3 && <button type="button" aria-expanded={showAll} onClick={() => setShowAll(current => !current)}>{showAll ? 'Show less' : 'View all'}</button>}
    </div>
    {activity.length ? <ul className="earnings-transactions">{(showAll ? activity : activity.slice(0, 3)).map(item =>
      <li key={`${item.type}:${item.id}`}><Transaction item={item} /></li>
    )}</ul> : <div className="earnings-empty"><p>No transactions in this period.</p><Link to="/schedule">View bookings <BrandIcon /></Link></div>}
  </section>;
}

function Transaction({ item }) {
  const outgoing = item.type === 'withdrawal';
  const title = outgoing ? withdrawalMethods[item.method].label : item.booking.service;
  const row = <>
    <span className={'earnings-transaction-icon ' + item.type}>
      {outgoing ? <HelperDashboardIcon name="wallet" size={19} /> : <BrandVisual context={title} />}
    </span>
    <span className="earnings-transaction-description"><strong>{title}</strong><small>{[outgoing ? 'Demo withdrawal' : item.amount > 0 ? 'Service payment' : 'Completed service', formatDay(item.day)].filter(Boolean).join(' · ')}</small></span>
    <strong className={outgoing ? 'withdrawn' : 'income'}>{item.amount ? (outgoing ? '−' : '+') : ''}{earningsMoney(item.amount)}</strong>
    <BrandIcon name="chevron" />
  </>;
  if (outgoing) return <Link className="earnings-transaction-row" to={withdrawalReceiptPath(item.id)}>{row}</Link>;
  const booking = item.booking;
  const details = [['Service amount', booking.price], ['Recorded payment', booking.paid],
    ...(booking.equipmentTotal ? [['Equipment', booking.equipmentTotal]] : []), ...(booking.refundAmount ? [['Refund', booking.refundAmount]] : [])];
  return <details>
    <summary className="earnings-transaction-row">{row}</summary>
    <div className="earnings-transaction-breakdown">
      <dl>{details.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{earningsMoney(Math.round((Number(amount) || 0) * 100))}</dd></div>)}
        <div><dt>Net earnings</dt><dd>{earningsMoney(item.amount)}</dd></div></dl>
      <Link to={'/flow/bookings/' + encodeURIComponent(item.id)}>View booking <BrandIcon /></Link>
    </div>
  </details>;
}

function EarningsOverview({ finance, error, loaded, onRetry, period, setPeriod }) {
  const reduced = useReducedMotion();
  return <main className="helper-earnings" aria-label="Earnings overview">
    <section className="earnings-balance" aria-labelledby="earnings-balance-label">
      <div className="earnings-balance-copy">
        <h2 id="earnings-balance-label">Available balance</h2>
        <p className="earnings-balance-amount"><span>EGP</span><strong>{loaded ? earningsAmount(finance.available) : '—'}</strong></p>
        {loaded && finance.available > 0 ? <MotionLink to={withdrawalPath} className="earnings-primary" whileTap={reduced ? undefined : { scale: .97 }}><HelperDashboardIcon name="wallet" size={16} /> Withdraw</MotionLink> :
          <button className="earnings-primary" type="button" disabled><HelperDashboardIcon name="wallet" size={16} /> Withdraw</button>}
      </div>
      <div className="earnings-balance-art" aria-hidden="true"><img src={artwork} alt="" width="130" height="130" /></div>
    </section>
    {error ? <p className="earnings-error" role="alert">Withdrawal history is unavailable. <button type="button" onClick={onRetry}>Try again</button></p> :
      <p className="earnings-note">Demo balance · Transfers stay in this prototype.</p>}
    <dl className="earnings-metrics">
      <div className="pending"><dt><BrandIcon name="clock" /> Pending earnings</dt><dd>{earningsMoney(finance.pending)}</dd></div>
      <div className="paid"><dt><BrandIcon name="check" /> Total withdrawn</dt><dd>{loaded ? earningsMoney(finance.withdrawn) : '—'}</dd></div>
    </dl>
    <EarningsChart chart={finance.chart} received={finance.received} period={period} setPeriod={setPeriod} />
    <EarningsTransactions activity={finance.activity} />
  </main>;
}

const stepLabels = ['Method', 'Details', 'Review'];

function TransferMethodIcon({ method }) {
  return <span className={'withdraw-method-icon ' + method} aria-hidden="true">
    {method === 'wallet' ? <HelperDashboardIcon name="wallet" size={23} /> :
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h18L12 4 3 9Zm1 10h16M7 10v6m5-6v6m5-6v6" /></svg>}
  </span>;
}

function TransferSummary({ transfer }) {
  return <dl className="withdraw-summary">
    <div><dt>Transfer method</dt><dd>{withdrawalMethods[transfer.method].label}</dd></div>
    <div><dt>Destination</dt><dd dir="ltr">•••• {transfer.lastFour}</dd></div>
    <div><dt>Amount</dt><dd>{earningsMoney(transfer.amount)}</dd></div>
  </dl>;
}

function Withdrawal({ finance, helperId }) {
  const reduced = useReducedMotion();
  const { search } = useLocation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState({ method: '', amount: '', destination: '' });
  const [transfer, setTransfer] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const reference = useRef(null);
  const step = Number(new URLSearchParams(search).get('step')) || 1;
  const method = withdrawalMethods[draft.method];
  if (finance.available <= 0) return <main className="helper-earnings withdraw-page"><div className="withdraw-panel"><h2>No balance to withdraw</h2><p>Payments from completed services will appear in Earnings.</p><Link className="earnings-primary" to={earningsPath}>Back to earnings</Link></div></main>;
  if (step < 1 || step > 3 || (!method && step > 1) || (step === 3 && !transfer)) return <Navigate replace to={withdrawalPath} />;

  const update = changes => { setError(''); setDraft(current => ({ ...current, ...changes })); };
  const advance = next => { setError(''); navigate(`${withdrawalPath}?step=${next}`); };
  function review(event) {
    event.preventDefault();
    try {
      setTransfer(validateWithdrawal(draft, finance.available));
      reference.current = uid();
      advance(3);
    } catch (issue) { setError(issue.message); }
  }
  async function confirm() {
    if (locked.current) return;
    locked.current = true;
    try {
      setPending(true);
      setError('');
      const receipt = await saveHelperWithdrawal(helperId, draft, finance.earned, reference.current);
      navigate(withdrawalReceiptPath(receipt.id), { replace: true });
    } catch (issue) {
      setError(issue.name === 'Error' ? issue.message : 'The withdrawal could not be saved. Try again.');
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  return <main className="helper-earnings withdraw-page">
    <ol className="withdraw-steps" aria-label="Withdrawal progress">{stepLabels.map((label, index) => <li key={label} aria-current={index + 1 === step ? 'step' : undefined} className={step > index + 1 ? 'complete' : undefined}><span>{step > index + 1 ? <BrandIcon name="check" /> : index + 1}</span>{label}</li>)}</ol>
    <motion.div className="withdraw-panel" key={step} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .2 }}>
      {step === 1 && <>
        <h2>Choose a transfer method</h2>
        <p className="withdraw-available">Available <strong>{earningsMoney(finance.available)}</strong></p>
        <fieldset className="withdraw-methods" aria-label="Transfer method">
          {Object.entries(withdrawalMethods).map(([key, item]) => <label key={key}>
            <TransferMethodIcon method={key} /><span><strong>{item.label}</strong><small>{item.detail}</small></span>
            <input type="radio" name="method" value={key} checked={draft.method === key} onChange={() => update({ method: key, destination: '' })} />
          </label>)}
        </fieldset>
        <button type="button" className="earnings-primary" disabled={!method} onClick={() => advance(2)}>Continue <BrandIcon /></button>
      </>}
      {step === 2 && <form onSubmit={review} noValidate>
        <h2>Enter transfer details</h2>
        <div className="withdraw-current-method"><TransferMethodIcon method={draft.method} /><strong>{method.label}</strong></div>
        <label className="withdraw-field"><span>Amount (EGP)</span><input aria-label="Amount (EGP)" type="text" inputMode="decimal" maxLength={15} placeholder="0.00" value={draft.amount} onChange={event => update({ amount: event.target.value })} /></label>
        <div className="withdraw-under-field"><span>{earningsMoney(finance.available)} available</span><button type="button" onClick={() => update({ amount: (finance.available / 100).toFixed(2) })}>Use full balance</button></div>
        <label className="withdraw-field"><span>{method.field}</span><input aria-label={method.field} type={draft.method === 'wallet' ? 'tel' : 'text'} maxLength={37} autoComplete="off" spellCheck={false} placeholder={draft.method === 'wallet' ? '01X XXXX XXXX' : 'EG…'} value={draft.destination} onChange={event => update({ destination: event.target.value })} /></label>
        <div className="withdraw-under-field"><span>Use sample details for this demo.</span><button type="button" onClick={() => update({ destination: method.example })}>Fill sample</button></div>
        {error && <p className="earnings-error" role="alert">{error}</p>}
        <button type="submit" className="earnings-primary">Review transfer <BrandIcon /></button>
      </form>}
      {step === 3 && <>
        <h2>Review your withdrawal</h2>
        <TransferSummary transfer={transfer} />
        {error && <p className="earnings-error" role="alert">{error}</p>}
        <button type="button" className="earnings-primary" disabled={pending} onClick={confirm}>{pending ? 'Saving withdrawal…' : 'Confirm demo transfer'}</button>
      </>}
    </motion.div>
    <p className="earnings-note">Demo transfer. No real money will move.</p>
  </main>;
}

function WithdrawalReceipt({ receipt }) {
  const reduced = useReducedMotion();
  if (!receipt) return <main className="helper-earnings withdraw-page"><div className="withdraw-panel"><h2>Receipt unavailable</h2><Link className="earnings-primary" to={earningsPath}>Back to earnings</Link></div></main>;
  return <main className="helper-earnings withdraw-page">
    <section className="withdraw-success" aria-labelledby="transfer-success-title">
      <motion.div className="withdraw-success-mark" initial={reduced ? false : { scale: .72, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: reduced ? 0 : .32, ease: [0.22, 1, 0.36, 1] }}><BrandIcon name="check" /></motion.div>
      <h2 id="transfer-success-title">Transfer successful</h2>
      <p>Your demo withdrawal has been recorded.</p>
      <strong>{earningsMoney(receipt.amount)}</strong>
    </section>
    <div className="withdraw-panel withdraw-receipt">
      <h2>Transfer receipt</h2>
      <TransferSummary transfer={receipt} />
      <dl className="withdraw-summary"><div><dt>Reference</dt><dd>MB-{receipt.id.slice(-8).toUpperCase()}</dd></div>
        <div><dt>Date</dt><dd>{dates.format(new Date(receipt.createdAt))}</dd></div></dl>
      <Link className="earnings-primary" to={earningsPath} replace>Done</Link>
    </div>
  </main>;
}

export default function HelperEarnings({ path }) {
  const app = useApp();
  const helper = app.workflow.helper;
  return <EarningsWorkspace key={helper.id || registeredHelperId} app={app} path={path} />;
}

function EarningsWorkspace({ app, path }) {
  const helper = app.workflow.helper;
  const helperId = helper.id || registeredHelperId;
  const { records, error, retry } = useWithdrawals(helperId);
  const [period, setPeriod] = useState('week');
  const finance = helperEarnings(app.bookings, helper, records || [], undefined, period);
  if (path === earningsPath || path === '/helper/payments') return <EarningsOverview finance={finance} loaded={records != null} error={error} onRetry={retry} period={period} setPeriod={setPeriod} />;
  if (error || !records) return <main className="helper-earnings withdraw-page"><div className="withdraw-panel" role="status">{error ? <><p>Withdrawal history could not be opened.</p><button className="earnings-primary" onClick={retry}>Try again</button></> : 'Loading withdrawals…'}</div></main>;
  if (path === withdrawalPath) return <Withdrawal finance={finance} helperId={helperId} />;
  const id = path.split('/').at(-1);
  return <WithdrawalReceipt receipt={records.find(item => encodeURIComponent(item.id) === id)} />;
}
