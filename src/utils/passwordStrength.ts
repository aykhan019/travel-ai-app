export type StrengthLevel = 'weak' | 'fair' | 'strong';

export interface PasswordCriteria {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export interface PasswordStrengthResult {
  level: StrengthLevel;
  label: string;
  color: string;
  score: number;
  criteria: PasswordCriteria;
}

export function checkPasswordStrength(password: string): PasswordStrengthResult {
  const criteria: PasswordCriteria = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const met = Object.values(criteria).filter(Boolean).length;

  if (met <= 2) {
    return {level: 'weak', label: 'Weak', color: '#FF453A', score: met / 5, criteria};
  }
  if (met <= 4) {
    return {level: 'fair', label: 'Fair', color: '#FF9F0A', score: met / 5, criteria};
  }
  return {level: 'strong', label: 'Strong', color: '#30D158', score: 1, criteria};
}

export function isPasswordPolicyMet(password: string): boolean {
  return checkPasswordStrength(password).level === 'strong';
}

export function getPasswordPolicyError(password: string): string | null {
  const {criteria} = checkPasswordStrength(password);

  if (!criteria.minLength) return 'Password must be at least 8 characters.';
  if (!criteria.hasUppercase) return 'Password must include an uppercase letter.';
  if (!criteria.hasLowercase) return 'Password must include a lowercase letter.';
  if (!criteria.hasNumber) return 'Password must include a number.';
  if (!criteria.hasSpecial) return 'Password must include a special character.';
  return null;
}
