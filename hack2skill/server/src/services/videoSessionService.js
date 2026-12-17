import crypto from 'crypto';
import SwapRequest from '../models/SwapRequest.js';
import { fail } from '../utils/api.js';

const isParticipant = (swap, userId) =>
  [String(swap.fromUser), String(swap.toUser)].includes(String(userId));

export const prepareVideoSession = async (swapId, userId) => {
  const swap = await SwapRequest.findById(swapId);
  if (!swap) throw fail('Swap request not found', 404);
  if (!isParticipant(swap, userId)) {
    throw fail('You are not a participant in this swap', 403);
  }
  if (swap.status !== 'ACCEPTED') {
    throw fail('Video sessions are available only for accepted swaps', 403);
  }

  if (!swap.meeting?.roomName) {
    swap.meeting = {
      ...(swap.meeting?.toObject?.() || swap.meeting || {}),
      roomName: `SkillSwap_${swap._id}_${crypto.randomBytes(18).toString('hex')}`,
      videoCreatedAt: new Date(),
    };
    await swap.save();
  }

  return swap.meeting;
};
