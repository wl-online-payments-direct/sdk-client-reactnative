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

import { vi } from 'vitest';
import type { SdkResponse } from '../../../src';
import type { ApiClient } from '../../../src/infrastructure/interfaces/ApiClient';
import { DefaultApiClient } from '../../../src/infrastructure/DefaultApiClient';

/**
 * Returns a spy on the given `ApiClient` method of `DefaultApiClient`. The
 * spy resolves with a successful response that holds `data`.
 */
export function getApiClientSpyMock<Method extends keyof ApiClient, Data>(
  method: Method,
  data: Data
) {
  const stub: SdkResponse<Data> = { success: true, status: 200, data };

  return vi
    .spyOn(DefaultApiClient.prototype as ApiClient, method)
    .mockResolvedValue(stub as never);
}
