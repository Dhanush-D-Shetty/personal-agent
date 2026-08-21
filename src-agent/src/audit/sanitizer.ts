export class SecretSanitizer {
  private static readonly SECRET_PATTERNS = [
    // OpenAI / LLM API Keys
    /sk-[a-zA-Z0-9_-]{20,}/g,
    // Google Gemini API Keys
    /AIza[0-9A-Za-z-_]{20,}/g,
    // NVIDIA NIM API Keys
    /nvapi-[a-zA-Z0-9_-]{20,}/g,
    // General API Keys / Access Tokens
    /(?:api_?key|access_?token|secret_?key)\s*[:=]\s*["']?([a-zA-Z0-9_\-\.]{16,})["']?/gi,
    // Authorization Headers
    /Bearer\s+[a-zA-Z0-9._-]+/gi,
    /Basic\s+[a-zA-Z0-9+/=]+/gi,
    // Passwords & Private Secrets
    /"password"\s*:\s*"[^"]+"/gi,
    /"secret"\s*:\s*"[^"]+"/gi,
  ];

  public static sanitizeString(input: string): string {
    if (!input || typeof input !== 'string') return input;

    let sanitized = input;
    for (const pattern of SecretSanitizer.SECRET_PATTERNS) {
      sanitized = sanitized.replace(pattern, '[REDACTED_SECRET]');
    }

    return sanitized;
  }

  public static sanitizeObject(obj: any): any {
    if (obj === null || obj === undefined) return obj;

    if (typeof obj === 'string') {
      return SecretSanitizer.sanitizeString(obj);
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => SecretSanitizer.sanitizeObject(item));
    }

    if (typeof obj === 'object') {
      const sanitizedObj: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        // Redact key names associated with sensitive secrets directly
        if (/password|secret|apikey|api_key|token|auth/i.test(key) && typeof value === 'string') {
          sanitizedObj[key] = '[REDACTED_SECRET]';
        } else {
          sanitizedObj[key] = SecretSanitizer.sanitizeObject(value);
        }
      }
      return sanitizedObj;
    }

    return obj;
  }
}
