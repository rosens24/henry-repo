const sensitivePatterns = [
  /\b(send|publish|post|email|text|sms)\b/i,
  /\b(charge|refund|spend|budget|launch campaign|increase ad)\b/i,
  /\b(delete|remove|drop|destroy|cancel)\b/i,
  /\b(deploy|push to production|merge|release)\b/i,
  /\b(update cleaner pay|change pricing)\b/i,
];

export function requiresApproval(command: string) {
  return sensitivePatterns.some((pattern) => pattern.test(command));
}

