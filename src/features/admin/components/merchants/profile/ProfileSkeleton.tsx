import { ProfileCard } from './ProfilePrimitives';

function Line({
  width = '100%',
  large = false,
}: {
  width?: number | string;
  large?: boolean;
}) {
  return (
    <span
      className={`amp-placeholder ${large ? 'amp-placeholder-large' : ''}`}
      style={{ width }}
    />
  );
}
export function ProfileSkeleton() {
  return (
    <div
      className="amp-profile-skeleton"
      role="status"
      aria-label="Loading merchant profile"
    >
      <span className="sr-only">Loading merchant profile…</span>
      <div aria-hidden="true" className="amp-content">
        <div className="amp-summary-row">
          <ProfileCard className="amp-business">
            <div className="amp-identity">
              <span className="amp-placeholder amp-placeholder-image" />
              <div>
                <Line width={200} />
                <Line width={96} large />
              </div>
              <Line width={88} large />
            </div>
            <dl className="amp-business-details">
              {[180, 140, 100, 120, 220, 110, 160, 200].map((width, i) => (
                <div key={i}>
                  <dt>
                    <Line width={100} />
                  </dt>
                  <dd>
                    <Line width={width} />
                    {i > 5 && <Line width={150} />}
                  </dd>
                </div>
              ))}
            </dl>
          </ProfileCard>
          <ProfileCard title="Verification Status" className="amp-verification">
            <div className="amp-tier">
              <Line width={80} />
              <Line width={120} large />
            </div>
            <div className="amp-loading-checks">
              {[80, 84, 200, 120, 160].map((width) => (
                <div key={width}>
                  <span className="amp-placeholder amp-placeholder-circle" />
                  <Line width={width} />
                </div>
              ))}
            </div>
            <Line large />
          </ProfileCard>
        </div>
        <div className="amp-people-row">
          <ProfileCard title="KYC Documents" className="amp-documents">
            <div className="amp-document-list">
              {[140, 170, 140, 170, 180].map((width, i) => (
                <div className="amp-document-row" key={i}>
                  <div>
                    <Line width={width} />
                    <Line width={100} />
                  </div>
                  <Line width={64} large />
                  <span className="amp-placeholder amp-placeholder-action" />
                </div>
              ))}
            </div>
          </ProfileCard>
          <ProfileCard title="Owners & Authorised Users" className="amp-users">
            <div className="amp-table-scroll">
              <table className="amp-table">
                <thead>
                  <tr>
                    {['Name', 'Email', 'Role', 'Last login', 'Action'].map(
                      (label) => (
                        <th key={label}>{label}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      {[130, 130, 54, 65, 44].map((width, j) => (
                        <td key={j}>
                          <Line width={width} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ProfileCard>
        </div>
        <div className="amp-plan-row">
          <ProfileCard title="Subscription Plan" className="amp-subscription">
            <div className="amp-inset amp-loading-plan">
              <Line width={140} large />
              <Line width={150} />
              <div>
                <Line large />
                <Line large />
              </div>
            </div>
            <Line width={240} />
            <div className="amp-loading-features">
              <Line large />
              <Line large />
              <Line large />
            </div>
          </ProfileCard>
          <ProfileCard title="Connected Channels">
            <div>
              {Array.from({ length: 4 }, (_, i) => (
                <div className="amp-channel-row" key={i}>
                  <span className="amp-placeholder amp-placeholder-circle" />
                  <div>
                    <Line width={90} />
                    <Line width={130} />
                  </div>
                  <Line width={72} />
                </div>
              ))}
            </div>
          </ProfileCard>
        </div>
        <div className="amp-finance-row">
          {['Refund Rate', 'Risk Score', 'Chargeback Rate'].map((title, i) => (
            <ProfileCard key={title} title={title}>
              {i === 0 && (
                <>
                  <Line width={110} large />
                  <Line width={140} />
                  <div className="amp-loading-stats">
                    <Line />
                    <Line />
                    <Line />
                  </div>
                  <Line width={180} />
                </>
              )}
              {i === 1 && (
                <>
                  <div className="amp-loading-risk">
                    <span className="amp-placeholder" />
                    <div>
                      <Line />
                      <Line />
                      <Line />
                    </div>
                  </div>
                  <Line width={140} />
                </>
              )}
              {i === 2 ? (
                <>
                  <div className="amp-loading-donut" />
                  <Line width={140} />
                  <div className="amp-loading-stats">
                    <Line />
                    <Line />
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="amp-loading-bars"
                    style={{ height: i === 0 ? 104 : 168 }}
                  >
                    {(i === 0
                      ? [1, 0.9, 0.85, 0.8, 0.8, 0.77]
                      : [0.72, 0.86, 0.58, 1, 0.94, 0.8]
                    ).map((height, j) => (
                      <span
                        key={j}
                        className="amp-placeholder"
                        style={{ height: `${height * 100}%` }}
                      />
                    ))}
                  </div>
                  <div className="amp-loading-months">
                    {Array.from({ length: 6 }, (_, i) => (
                      <Line key={i} width={24} />
                    ))}
                  </div>
                </>
              )}
            </ProfileCard>
          ))}
        </div>
        <ProfileCard title="Support History" className="amp-support">
          <div className="amp-table-scroll">
            <table className="amp-table amp-support-table">
              <thead>
                <tr>
                  {[
                    '',
                    'Ticket ID',
                    'Subject',
                    'Status',
                    'Assigned agent',
                    'Opened',
                    'Resolved',
                    'Action',
                  ].map((label, i) => (
                    <th key={i}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 8 }, (_, i) => (
                  <tr key={i}>
                    {[20, 70, 160, 78, 98, 70, 70, 20].map((width, j) => (
                      <td key={j}>
                        <Line width={width} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Line width={200} />
        </ProfileCard>
      </div>
    </div>
  );
}
