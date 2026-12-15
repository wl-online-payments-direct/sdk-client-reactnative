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

import { cardPaymentProductJson } from '../../../__fixtures__/payment-product-json';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountOnFileJson,
  accountOnFileWithCardHolderNameCanWriteJson,
  accountOnFileWithMustWriteCvvJson,
} from '../../../__fixtures__/account-on-file-json';
import { DefaultEncryptionService } from '../../../../src/services/DefaultEncryptionService';
import type { EncryptionService } from '../../../../src/services/interfaces/EncryptionService';
import { CacheManager } from '../../../../src/infrastructure/utils/CacheManager';
import { TestApiClient } from '../../testUtils/TestApiClient';
import { futureExpiryDate } from '../../../testUtils/expiryDate';
import {
  AccountOnFile,
  InvalidArgumentError,
  PaymentProduct,
  PaymentRequest,
} from '../../../../src';
import { DefaultPaymentProductFactory } from '../../../../src/infrastructure/factories/DefaultPaymentProductFactory';
import { Encryptor } from '../../../../src/infrastructure/encryption/Encryptor';
import type { DeviceInformationProvider } from '../../../../src/infrastructure/interfaces/DeviceInformationProvider';

let paymentProduct: PaymentProduct;
let paymentRequest: PaymentRequest;
let accountOnFile: AccountOnFile;

beforeEach(() => {
  paymentProduct = new DefaultPaymentProductFactory().createPaymentProduct(
    cardPaymentProductJson
  );
  accountOnFile = new DefaultPaymentProductFactory().createAccountOnFile(
    accountOnFileJson
  );
  paymentRequest = new PaymentRequest(paymentProduct);
});

describe('getField', () => {
  it('should return field for existing field `expiryDate`', () => {
    const field = paymentRequest.getField('expiryDate');
    expect(field.getType()).toBe('expirydate');
    expect(field.getId()).toBe('expiryDate');
  });

  it('should throw error for non-existing field `someField`', () => {
    expect(() => paymentRequest.getField('someField')).toThrowError();
  });
});

describe('getValues', () => {
  it('should return correct length`', () => {
    const fieldExpiryDate = paymentRequest.getField('expiryDate');
    const fieldCvv = paymentRequest.getField('cvv');
    const fieldCardNumber = paymentRequest.getField('cardNumber');

    expect(fieldExpiryDate.getValue()).toBe(undefined);
    expect(fieldCvv.getValue()).toBe(undefined);
    expect(fieldCardNumber.getValue()).toBe(undefined);

    fieldExpiryDate.setValue('12-35');
    fieldCvv.setValue('123');
    fieldCardNumber.setValue('1234567890123456789');

    const fields = paymentRequest.getValues();

    expect(Object.keys(fields).length).toBe(3);

    expect(paymentRequest.getValue('expiryDate')).toBe('1235');
    expect(paymentRequest.getValue('cvv')).toBe('123');
    expect(paymentRequest.getValue('cardNumber')).toBe('1234567890123456789');

    expect(fieldExpiryDate.getValue()).toBe('1235');
    expect(fieldCvv.getValue()).toBe('123');
    expect(fieldCardNumber.getValue()).toBe('1234567890123456789');
  });
});

describe('get and set values', () => {
  it('should get value `123` for `cvv` fieldId', () => {
    const field = paymentRequest.getField('cvv');
    field.setValue('123');

    const value = paymentRequest.getValue('cvv');
    expect(value).toBe('123');
  });

  it('should set value `123` for `cvv` fieldId', () => {
    const field = paymentRequest.getField('cvv');
    expect(field.getValue()).toBe(undefined);

    paymentRequest.setValue('cvv', '123');
    const value = paymentRequest.getValue('cvv');
    expect(value).toBe('123');
  });
});

describe('setAccountOnFile and getAccountOnFile', () => {
  it('should set and get `accountOnFile`', () => {
    expect(paymentRequest.getAccountOnFile()).toBe(undefined);

    paymentRequest.setAccountOnFile(accountOnFile);

    expect(paymentRequest.getAccountOnFile()).not.toBe(undefined);
    expect(paymentRequest.getAccountOnFile()?.id).toBe('1234');
  });

  it('should do nothing when called with undefined', () => {
    paymentRequest.setAccountOnFile(accountOnFile);
    paymentRequest.setAccountOnFile(undefined);

    // Early return: accountOnFile remains set
    expect(paymentRequest.getAccountOnFile()?.id).toBe('1234');
  });
});

describe('setTokenize and getTokenize', () => {
  it('should set and get `tokenize`', () => {
    expect(paymentRequest.getTokenize()).toBe(false);

    paymentRequest.setTokenize(true);

    expect(paymentRequest.getTokenize()).toBe(true);
  });

  it('should reset tokenize back to false', () => {
    paymentRequest.setTokenize(true);
    paymentRequest.setTokenize(false);

    expect(paymentRequest.getTokenize()).toBe(false);
  });
});

describe('Test values that are `READ_ONLY`', () => {
  beforeEach(() => {
    paymentProduct = new DefaultPaymentProductFactory().createPaymentProduct(
      cardPaymentProductJson
    );
    accountOnFile = new DefaultPaymentProductFactory().createAccountOnFile(
      accountOnFileJson
    );
    paymentRequest = new PaymentRequest(paymentProduct, accountOnFile);
  });

  it('should return undefined when `getValue` called for `READ_ONLY` fields', () => {
    expect(paymentRequest.getValue('cardNumber')).toBe(undefined);
  });

  it('should remove field values after setting accountOnFile, and return `undefined` if `READ_ONLY`', () => {
    const localPaymentRequest = new PaymentRequest(paymentProduct);
    expect(localPaymentRequest.getAccountOnFile()).toBe(undefined);

    localPaymentRequest.getField('cardNumber').setValue('1111111111');
    localPaymentRequest.setAccountOnFile(accountOnFile);

    expect(() =>
      localPaymentRequest.getField('cardNumber').setValue('2222222222')
    ).toThrowError();
    expect(localPaymentRequest.getField('cardNumber').getValue()).toBe(
      undefined
    );
    expect(paymentRequest.getAccountOnFile()).not.toBe(undefined);
    expect(paymentRequest.getAccountOnFile()?.id).toBe('1234');
  });
});

describe('validate', () => {
  it('should return errors for `cvv`, `cardNumber`, `expiryDate`: `Field required.` if no `accountOnFile` provided.', () => {
    paymentRequest = new PaymentRequest(paymentProduct);
    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBe(3);
  });

  it('should return errors for `cvv` and `expiryDate`: `Field required.` if `accountOnFile` provided.', () => {
    paymentRequest.setAccountOnFile(accountOnFile);
    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBe(2);
  });

  it('should return empty `errors` and `isValid` when all fields set correctly', () => {
    paymentRequest.setValue('cardNumber', '7822551678890142249');
    paymentRequest.setValue('expiryDate', futureExpiryDate('MM/yyyy'));
    paymentRequest.setValue('cvv', '123');
    paymentRequest.setValue('cardholderName', 'test');

    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(true);
    expect(validationResult.errors.length).toBe(0);
  });

  it('should return error for `cvv` when it is `MUST_WRITE` in accountOnFile and user provides no value with AOF', () => {
    const accountOnFileWithMustWriteCvv =
      new DefaultPaymentProductFactory().createAccountOnFile(
        accountOnFileWithMustWriteCvvJson
      );
    paymentRequest.setAccountOnFile(accountOnFileWithMustWriteCvv);

    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBe(1);
  });

  it('should return error for `cvv` when it is `MUST_WRITE` and user provides invalid value with AOF', () => {
    const accountOnFileWithMustWriteCvv =
      new DefaultPaymentProductFactory().createAccountOnFile(
        accountOnFileWithMustWriteCvvJson
      );
    paymentRequest.setAccountOnFile(accountOnFileWithMustWriteCvv);
    paymentRequest.setValue('cvv', '1');

    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBe(1);
  });

  it('should pass validation when `cvv` is `MUST_WRITE` and user provides valid value', () => {
    const accountOnFileWithMustWriteCvv =
      new DefaultPaymentProductFactory().createAccountOnFile(
        accountOnFileWithMustWriteCvvJson
      );
    paymentRequest.setAccountOnFile(accountOnFileWithMustWriteCvv);
    paymentRequest.setValue('cvv', '123');

    const validationResult = paymentRequest.validate();
    expect(validationResult.isValid).toBe(true);
    expect(validationResult.errors.length).toBe(0);
  });

  it('should pass validation when `cardholderName` is `CAN_WRITE` and user does not provide value it should not validate it', () => {
    const accountOnFileWithCanWriteCardholderName =
      new DefaultPaymentProductFactory().createAccountOnFile(
        accountOnFileWithCardHolderNameCanWriteJson
      );
    paymentRequest.setAccountOnFile(accountOnFileWithCanWriteCardholderName);
    paymentRequest.setValue('cardNumber', '7822551678890142249');
    paymentRequest.setValue('expiryDate', futureExpiryDate('MM/yyyy'));
    paymentRequest.setValue('cvv', '123');

    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(true);
    expect(validationResult.errors.length).toBe(0);
  });

  it('should not pass validation when `cvv` is `MUST_WRITE` and user does not provide value', () => {
    const accountOnFileWithMustWriteCvv =
      new DefaultPaymentProductFactory().createAccountOnFile(
        accountOnFileWithMustWriteCvvJson
      );
    paymentRequest.setAccountOnFile(accountOnFileWithMustWriteCvv);
    paymentRequest.setValue('expiryDate', futureExpiryDate('MM/yyyy'));

    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBe(1);
  });

  it('should return error for `cardholderName` when it is `CAN_WRITE` and user provides an invalid value', () => {
    const accountOnFileWithCanWriteCardholderName =
      new DefaultPaymentProductFactory().createAccountOnFile(
        accountOnFileWithCardHolderNameCanWriteJson
      );
    paymentRequest.setAccountOnFile(accountOnFileWithCanWriteCardholderName);
    paymentRequest.setValue('cardNumber', '4567350000427977');
    paymentRequest.setValue('expiryDate', futureExpiryDate('MM/yyyy'));
    paymentRequest.setValue('cvv', '123');
    paymentRequest.setValue('cardholderName', 'x'); // too short, minLength is 2

    const validationResult = paymentRequest.validate();

    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBe(1);
  });
});

describe('encrypt', () => {
  let service: EncryptionService;

  beforeEach(() => {
    const mockDeviceInformationProvider: DeviceInformationProvider = {
      getMetadata: () => ({
        screenSize: '1080x1920',
        platformIdentifier: 'test-platform',
        sdkIdentifier: 'test-sdk',
        sdkCreator: 'test-creator',
        appIdentifier: 'test-creator',
        deviceBrand: 'Apple',
        deviceType: 'iPhone',
      }),
    };

    const encryptor = new Encryptor({
      clientSessionId: 'test-session-id',
    });

    service = new DefaultEncryptionService(
      encryptor,
      mockDeviceInformationProvider,
      new CacheManager(),
      new TestApiClient()
    );

    paymentProduct = new DefaultPaymentProductFactory().createPaymentProduct(
      cardPaymentProductJson
    );

    paymentRequest = new PaymentRequest(paymentProduct);
  });

  it('should throw error if mandatory data not set', async () => {
    await expect(
      service.encryptPaymentRequest(paymentRequest)
    ).rejects.toBeInstanceOf(InvalidArgumentError);
  });
});
