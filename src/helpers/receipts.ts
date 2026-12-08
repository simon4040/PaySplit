/** Reads what a deposit or payout really did from its transaction receipt (never from a guess). */
import { parseEventLogs, type Abi, type TransactionReceipt } from 'viem'

export interface PayoutReceipt {
  kind: 'payout'
  amount: bigint
  recipientCount: number
  txHash: `0x${string}`
}
export interface DepositReceipt {
  kind: 'deposit'
  net: bigint
  fee: bigint
  txHash: `0x${string}`
}
export type Receipt = PayoutReceipt | DepositReceipt

function factoryLogs(receipt: TransactionReceipt, factory: string) {
  return receipt.logs.filter(l => l.address.toLowerCase() === factory.toLowerCase())
}

/** The factory's Distributed event for this split, or null if the receipt has none. */
export function readPayout(
  receipt: TransactionReceipt | undefined, abi: readonly unknown[], factory: string, splitId: bigint,
): PayoutReceipt | null {
  if (!receipt) return null
  const events = parseEventLogs({ abi: abi as Abi, logs: factoryLogs(receipt, factory), eventName: 'Distributed' })
  for (const e of events) {
    const a = e.args as unknown as { splitId: bigint; totalAmount: bigint; recipientCount: bigint }
    if (a.splitId === splitId) {
      return { kind: 'payout', amount: a.totalAmount, recipientCount: Number(a.recipientCount), txHash: receipt.transactionHash }
    }
  }
  return null
}

/** The factory's Deposited event for this split, or null if the receipt has none. */
export function readDeposit(
  receipt: TransactionReceipt | undefined, abi: readonly unknown[], factory: string, splitId: bigint,
): DepositReceipt | null {
  if (!receipt) return null
  const events = parseEventLogs({ abi: abi as Abi, logs: factoryLogs(receipt, factory), eventName: 'Deposited' })
  for (const e of events) {
    const a = e.args as unknown as { splitId: bigint; netAmount: bigint; fee: bigint }
    if (a.splitId === splitId) {
      return { kind: 'deposit', net: a.netAmount, fee: a.fee, txHash: receipt.transactionHash }
    }
  }
  return null
}
