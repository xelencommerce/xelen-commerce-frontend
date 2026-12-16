import {
  dailyBarHeights,
  dailyFlagSummary,
  dailySettlementSummary,
} from '../../data/payment-reports';
import { DetailCard, DetailList } from './PaymentDetailPrimitives';
export function DailyReportContent() {
  return (
    <>
      <DetailCard
        title="Transaction summary"
        className="ap-transaction-summary"
      >
        <p className="ap-chart-caption">
          Transactions per hour · peak 12:00 (700)
        </p>
        <div
          className="ap-hour-chart"
          role="group"
          aria-label="Illustrated hourly transaction activity; peak at 12:00, 700 transactions"
        >
          {dailyBarHeights.map((height, hour) => (
            <button
              key={hour}
              type="button"
              className="ap-hour-bar"
              style={{ height: height + '%' }}
              data-peak={hour === 12}
              aria-label={`${String(hour).padStart(2, '0')}:00${hour === 12 ? ' — peak, 700 transactions' : ' — illustrated activity'}`}
            >
              <span>
                {String(hour).padStart(2, '0')}:00{hour === 12 ? ' · 700' : ''}
              </span>
            </button>
          ))}
        </div>
        <div className="ap-hour-axis">
          {['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:00'].map(
            (time) => (
              <span key={time}>{time}</span>
            ),
          )}
        </div>
      </DetailCard>
      <div className="ap-report-summaries">
        <DetailCard title="Settlement summary" className="ap-daily-settlements">
          <DetailList rows={dailySettlementSummary} />
        </DetailCard>
        <DetailCard title="Flag summary">
          <div
            className="ap-table-scroll"
            role="region"
            aria-label="Daily flag summary"
            tabIndex={0}
          >
            <table className="ap-table ap-flag-summary">
              <thead>
                <tr>
                  <th scope="col">Flag type</th>
                  <th scope="col">Count</th>
                  <th scope="col">Change vs yesterday</th>
                </tr>
              </thead>
              <tbody>
                {dailyFlagSummary.map((row) => (
                  <tr key={row.type}>
                    <td>{row.type}</td>
                    <td>{row.count}</td>
                    <td>
                      <span
                        className="ap-kpi-tag"
                        data-tone={
                          row.change > 0
                            ? 'negative'
                            : row.change < 0
                              ? 'positive'
                              : 'neutral'
                        }
                      >
                        {row.change > 0 ? '+' : ''}
                        {row.change === -1 ? '−1' : row.change}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DetailCard>
      </div>
    </>
  );
}
