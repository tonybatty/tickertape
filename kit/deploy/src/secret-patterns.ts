export interface SecretPattern {
  name: string;
  pattern: RegExp;
}

/** What a secret looks like. Tight, to keep false hits rare. */
export const SECRET_PATTERNS: SecretPattern[] = [
  { name: "AWS access key id", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: "private key header", pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----/ },
  { name: "GitHub token", pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: "GitHub fine-grained token", pattern: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
  {
    name: "assigned secret",
    pattern: /\b(?:api[_-]?key|secret|token|password)\b["']?\s*[:=]\s*["'][A-Za-z0-9/+=_-]{20,}["']/i,
  },
];

export interface SecretAllowEntry {
  /** The start of the commit hash. */
  commit: string;
  file: string;
  reason: string;
}

/** Known false hits, by commit and file. None yet. */
export const SECRET_ALLOW: SecretAllowEntry[] = [];
