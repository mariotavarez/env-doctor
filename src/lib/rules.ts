/**
 * Validation rule definitions — patterns and thresholds used by validator.ts
 */

/** Patterns that indicate a placeholder / dummy value */
export const PLACEHOLDER_PATTERNS: RegExp[] = [
  /^your[_\-]?\w*here$/i,
  /^change[_\-]?me$/i,
  /^replace[_\-]?me$/i,
  /^todo$/i,
  /^xxx+$/i,
  /^123456(78)?$/i,
  /^test$/i,
  /^example$/i,
  /^changethis$/i,
  /^<.+>$/, // angle bracket placeholders like <YOUR_KEY>
  /^\[.+\]$/, // bracket placeholders like [YOUR_KEY]
  /^placeholder$/i,
  /^dummy$/i,
  /^fake$/i,
  /^sample$/i,
  /^your_.*$/i,
  /^.*_here$/i,
];

/** Key name fragments that indicate the value should be a strong secret */
export const SECRET_KEY_PATTERNS: RegExp[] = [
  /SECRET/i,
  /PASSWORD/i,
  /PASSWD/i,
  /TOKEN/i,
  /API_?KEY/i,
  /PRIVATE_?KEY/i,
  /AUTH_?KEY/i,
  /SIGNING_?KEY/i,
  /ENCRYPTION_?KEY/i,
  /HMAC/i,
  /JWT/i,
];

/** Minimum character length for a secret value to be considered strong */
export const MIN_SECRET_LENGTH = 16;

/** Key patterns that commonly hold a host/URL that shouldn't point to localhost in production */
export const LOCAL_HOST_KEY_PATTERNS: RegExp[] = [
  /DATABASE_?URL/i,
  /DB_HOST/i,
  /REDIS_?URL/i,
  /REDIS_HOST/i,
  /MONGO(DB)?_(URI|URL)/i,
  /MYSQL_HOST/i,
  /POSTGRES(QL)?_HOST/i,
  /BROKER_?URL/i,
  /AMQP_?URL/i,
  /ELASTICSEARCH_?URL/i,
];

/** Patterns that indicate a localhost/loopback address */
export const LOCALHOST_VALUE_PATTERNS: RegExp[] = [
  /localhost/i,
  /127\.0\.0\.1/,
  /0\.0\.0\.0/,
  /::1/,
];
