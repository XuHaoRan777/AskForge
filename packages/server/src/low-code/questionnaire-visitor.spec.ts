import { isQuestionnaireVisitorId } from '@lowcode/share';
import { BadRequestException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { LowCodeController } from './low-code.controller';
import { LowCodeService } from './low-code.service';

describe('isQuestionnaireVisitorId', () => {
  it('accepts UUID v4 values', () => {
    expect(isQuestionnaireVisitorId('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isQuestionnaireVisitorId('550E8400-E29B-41D4-A716-446655440000')).toBe(true);
  });

  it.each([undefined, null, 42, '', '550e8400-e29b-11d4-a716-446655440000', '550e8400-e29b-41d4-7716-446655440000', 'not-a-uuid'])(
    'rejects %p', value => {
      expect(isQuestionnaireVisitorId(value)).toBe(false);
    },
  );
});

describe('visitor ID request handling', () => {
  const visitorId = '550e8400-e29b-41d4-a716-446655440000';
  const dataSource = {
    manager: { findOne: jest.fn(), findOneBy: jest.fn() },
    transaction: jest.fn(),
  } as unknown as DataSource;

  beforeEach(() => jest.clearAllMocks());

  it.each([undefined, '', 'invalid', '550e8400-e29b-11d4-a716-446655440000'])(
    'treats query visitor ID %p as not submitted without database access', async value => {
      const service = new LowCodeService(dataSource);
      await expect(service.isQuestionDataPosted(value, 1)).resolves.toBe(false);
      expect(dataSource.manager.findOne).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, '', 'invalid', '550e8400-e29b-11d4-a716-446655440000'])(
    'rejects submit visitor ID %p before opening a transaction', async value => {
      const service = new LowCodeService(dataSource);
      await expect(service.postQuestionData({ page_id: 1, props: [], visitorId: value as string }))
        .rejects.toBeInstanceOf(BadRequestException);
      expect(dataSource.transaction).not.toHaveBeenCalled();
    },
  );

  it('passes the visitor UUID through the anonymous controller routes', async () => {
    const service = {
      isQuestionDataPosted: jest.fn().mockResolvedValue(false),
      postQuestionData: jest.fn().mockResolvedValue({ data: true }),
    } as unknown as LowCodeService;
    const controller = new LowCodeController(service);

    await controller.isQuestionDataPosted(1, visitorId);
    await controller.postQuestionData({ page_id: 1, props: [], visitorId });

    expect(service.isQuestionDataPosted).toHaveBeenCalledWith(visitorId, 1);
    expect(service.postQuestionData).toHaveBeenCalledWith({ page_id: 1, props: [], visitorId });
  });
});
