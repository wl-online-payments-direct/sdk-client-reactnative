/*
 * Do not remove or alter the notices in this preamble.
 *
 * This software is owned by Worldline and may not be be altered, copied, reproduced, republished, uploaded, posted, transmitted or distributed in any way, without the prior written consent of Worldline.
 *
 * Copyright © 2026 Worldline and/or its affiliates.
 *
 * All rights reserved. License grant and user rights and obligations according to the applicable license agreement.
 *
 * Please contact Worldline for questions regarding license and user rights.
 */

export type ExpiryDateFormat = 'MMyy' | 'MMyyyy' | 'MM/yyyy';

const YEARS_AHEAD = 5;

/**
 * Returns a card expiry date that is always valid: the current month five years from now, in the given format.
 * Use it instead of a fixed date, so that tests do not fail once that date has passed.
 */
export function futureExpiryDate(format: ExpiryDateFormat): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear() + YEARS_AHEAD);

  switch (format) {
    case 'MMyy':
      return `${month}${year.slice(-2)}`;
    case 'MMyyyy':
      return `${month}${year}`;
    case 'MM/yyyy':
      return `${month}/${year}`;
  }
}
