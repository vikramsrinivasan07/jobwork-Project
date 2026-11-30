import { Link } from 'react-router-dom';

export default function GuidePage() {
  return (
    <main className="guide">
      <h1>How job work tracking works</h1>
      <p className="muted">From sending raw components to a subcontractor until every piece is accounted for.</p>

      <h2>1. Create an order</h2>
      <p>Go to <Link to="/orders/new">New order</Link>. Enter the subcontractor, item, process, quantity, rate per piece and the date you expect the material back. Status starts as <strong>Open</strong>.</p>

      <h2>2. Dispatch material</h2>
      <p>On the order, choose <strong>Dispatch material</strong>. Enter a unique delivery challan (DC) number, the date and how many pieces you are sending. You can send in several lots, but the total can never exceed the ordered quantity.</p>

      <h2>3. Record returns</h2>
      <p>When processed pieces come back, choose <strong>Record return</strong> and split them into <strong>accepted</strong>, <strong>rejected</strong>, <strong>rework</strong> and <strong>scrap</strong>. The form shows how many pieces stay pending as you type and blocks a total that is higher than what is pending. You review a summary, then confirm. Partial returns are normal: record each batch when it arrives.</p>

      <h2>4. The order closes by itself</h2>
      <p>When every ordered piece has been dispatched and nothing is pending, the status becomes <strong>Closed</strong>.</p>

      <h2>Worked example: 200 pieces</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Action</th><th scope="col">Sent</th><th scope="col">Accepted</th><th scope="col">Rejected</th><th scope="col">Rework</th><th scope="col">Scrap</th><th scope="col">Pending</th><th scope="col">Status</th></tr></thead>
          <tbody>
            <tr><td>Create order</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>Open</td></tr>
            <tr><td>Dispatch 120 (DC-1)</td><td>120</td><td>0</td><td>0</td><td>0</td><td>0</td><td>120</td><td>Partially dispatched</td></tr>
            <tr><td>Dispatch 80 (DC-2)</td><td>200</td><td>0</td><td>0</td><td>0</td><td>0</td><td>200</td><td>In process</td></tr>
            <tr><td>Return 120 / 10 / 15 / 5</td><td>200</td><td>120</td><td>10</td><td>15</td><td>5</td><td>50</td><td>Partially returned</td></tr>
            <tr><td>Return 50 accepted</td><td>200</td><td>170</td><td>10</td><td>15</td><td>5</td><td>0</td><td>Closed</td></tr>
          </tbody>
        </table>
      </div>
      <p>At every step: accepted + rejected + rework + scrap + pending = sent.</p>

      <h2>Status meanings</h2>
      <ul>
        <li><strong>Open</strong>: nothing dispatched yet.</li>
        <li><strong>Partially dispatched</strong>: some, but not all, ordered pieces are sent and nothing has come back.</li>
        <li><strong>In process</strong>: all ordered pieces are sent and nothing has come back.</li>
        <li><strong>Partially returned</strong>: some pieces have come back and the order is not closed yet.</li>
        <li><strong>Closed</strong>: everything is dispatched and nothing is pending.</li>
        <li><strong>Overdue</strong> is a flag, not a status: the expected return date has passed and the order is not closed.</li>
      </ul>

      <h2>Fixing a mistake</h2>
      <p>Dispatches and returns can never be edited or deleted. On the order&rsquo;s history, choose <strong>Reverse…</strong> and give a reason. A new reversal entry cancels the original and the pieces go back to pending (or unsent). Then record the correct entry. A dispatch can only be reversed if the returns already recorded still fit.</p>
    </main>
  );
}
