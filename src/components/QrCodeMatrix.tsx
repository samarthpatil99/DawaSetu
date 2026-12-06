import React, { useMemo } from 'react';
import { buildDeterministicQrMatrix } from '../utils/printablePass';

interface QrCodeMatrixProps {
  token: string;
  size?: number;
  className?: string;
}

export const QrCodeMatrix: React.FC<QrCodeMatrixProps> = ({
  token,
  size = 112,
  className = '',
}) => {
  const matrix = useMemo(() => buildDeterministicQrMatrix(token), [token]);
  const gridSize = matrix.length;

  return (
    <svg
      viewBox={`0 0 ${gridSize + 2} ${gridSize + 2}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Counter pickup QR code for token ${token}`}
      className={className}
    >
      <rect width={gridSize + 2} height={gridSize + 2} fill="#ffffff" />
      {matrix.map((row, rIdx) =>
        row.map((filled, cIdx) =>
          filled ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx + 1}
              y={rIdx + 1}
              width="1"
              height="1"
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
};
