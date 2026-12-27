import { describe, expect, it } from 'vitest';
import { LocalGameRepository } from '../db/LocalGameRepository.js';
import { HouseholdService } from './HouseholdService.js';
import { MovingService } from './MovingService.js';

async function approvedMove() {
  const repository = new LocalGameRepository();
  const households = new HouseholdService(repository);
  const household = await households.createSoloExplorer('alice');
  await households.joinHousehold('bob', household.inviteCode);
  const service = new MovingService(repository, households);
  const vote = await service.openMoveVote(household.id, 'alice', 'courtyard_2bhk');
  const approved = await service.castMoveVote(vote.id, 'bob', 'yes');
  expect(approved.resolution).toBe('approved');
  await service.packObject(household.id, 'alice', 'starter-box:core', 'keep');
  return { repository, service, householdId: household.id };
}

describe('moving commit', () => {
  it('charges a move once when the same approved plan is committed under a second idempotency key', async () => {
    const { repository, service, householdId } = await approvedMove();

    const first = await service.commitMove(householdId, 'alice', 'move-key-one');
    expect(first.household.propertyId).toBe('10000000-0000-4000-8000-000000000003');
    const walletAfterFirst = first.household.sharedWallet;

    await expect(service.commitMove(householdId, 'alice', 'move-key-two')).rejects.toThrow(/already/i);

    const stored = await repository.getHousehold(householdId);
    expect(stored?.sharedWallet).toBe(walletAfterFirst);
    const transactions = await repository.listTransactions(householdId);
    expect(transactions.filter((transaction) => transaction.type === 'moving')).toHaveLength(1);
  });
});
