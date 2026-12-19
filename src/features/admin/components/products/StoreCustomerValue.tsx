import { TrendingUp } from 'lucide-react';
import { StoreCard } from './StorePrimitives';
export function StoreCustomerValue() {
  return (
    <StoreCard title="Customer Lifetime Value" className="ps-customer-value">
      <div className="ps-value-heading">
        <strong>$1,847.23</strong>
        <span>
          <TrendingUp size={20} />
        </span>
      </div>
      <p>
        vs $1,512.40 last quarter{' '}
        <span className="ap-badge ps-badge" data-tone="positive">
          +22.1%
        </span>
      </p>
      <div className="ps-order-summary">
        {[
          ['Avg. order value', '$153.94'],
          ['Purchase frequency', '0.7x / month'],
          ['Last purchase', 'Jul 25, 2027'],
        ].map(([label, value]) => (
          <div key={label}>
            <p>{label}</p>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="ps-value-chart">
        <svg
          viewBox="0 0 710 250"
          role="img"
          aria-label="Figma sample lifetime value trend from January 2026 to July 2027; fixed illustration, not live analytics"
        >
          <defs>
            <linearGradient
              id="store-customer-area"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop stopColor="#35b46f" stopOpacity=".14" />
              <stop offset="1" stopColor="#35b46f" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[20, 86, 152, 218].map((y, i) => (
            <g key={y}>
              <line
                x1="32"
                x2="698"
                y1={y}
                y2={y}
                stroke="#e4e4e4"
                strokeDasharray={i === 3 ? '0' : '3 4'}
              />
              <text x="0" y={y + 4} fill="#6b6b6b" fontSize="12">
                {['1.8k', '1.2k', '600', '0'][i]}
              </text>
            </g>
          ))}
          <path
            d="M32 212 C60 196 78 180 95 176 S115 201 150 191 S184 146 220 151 S275 184 305 180 S336 135 352 118 S382 91 405 107 S435 103 454 105 S477 123 509 126 S569 164 600 165 S627 153 653 138 S683 75 698 38 L698 218 L32 218Z"
            fill="url(#store-customer-area)"
          />
          <path
            d="M32 212 C60 196 78 180 95 176 S115 201 150 191 S184 146 220 151 S275 184 305 180 S336 135 352 118 S382 91 405 107 S435 103 454 105 S477 123 509 126 S569 164 600 165 S627 153 653 138 S683 75 698 38"
            fill="none"
            stroke="#35b46f"
            strokeWidth="2.5"
          />
          <ellipse
            cx="698"
            cy="38"
            rx="7"
            ry="5"
            fill="#35b46f"
            stroke="white"
            strokeWidth="2"
          />
          {[
            'Jan 26',
            'Apr 26',
            'Jul 26',
            'Oct 26',
            'Jan 27',
            'Apr 27',
            'Jul 27',
          ].map((label, i) => (
            <text
              x={45 + i * 106}
              y="248"
              key={label}
              textAnchor="middle"
              fontSize="12"
              fill="#6b6b6b"
            >
              {label}
            </text>
          ))}
        </svg>
      </div>
    </StoreCard>
  );
}
