/**
 * Word-level LCS Diff Utility
 *
 * Used by OutputSection's "Compare" tab to visualize exact changes between
 * a previous cover letter draft and a newly regenerated/edited version.
 */

export interface DiffToken {
  type: 'equal' | 'added' | 'removed';
  value: string;
}

export function computeWordDiff(beforeText: string, afterText: string): DiffToken[] {
  const a = beforeText.split(/(\s+)/);
  const b = afterText.split(/(\s+)/);

  // Guard extremely long inputs against O(N*M) memory blowup
  if (a.length * b.length > 180_000) {
    return [
      { type: 'removed', value: beforeText },
      { type: 'added', value: afterText },
    ];
  }

  const m = a.length;
  const n = b.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const result: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      pushToken(result, 'equal', a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      pushToken(result, 'removed', a[i]);
      i++;
    } else {
      pushToken(result, 'added', b[j]);
      j++;
    }
  }
  while (i < m) {
    pushToken(result, 'removed', a[i]);
    i++;
  }
  while (j < n) {
    pushToken(result, 'added', b[j]);
    j++;
  }

  return result;
}

function pushToken(list: DiffToken[], type: DiffToken['type'], value: string): void {
  const prev = list[list.length - 1];
  if (prev && prev.type === type) {
    prev.value += value;
  } else {
    list.push({ type, value });
  }
}
