// The account an order is sized for: an API wallet resolves to the account that approved it,
// and a unified account holds its collateral as spot USDC.
type Info = (body: { type: string; user: string }) => Promise<any>

export async function readAccount(info: Info, address: string): Promise<{ address: string; usd: number }> {
  const role = await info({ type: 'userRole', user: address })
  const account = role?.role === 'agent' && typeof role.data?.user === 'string' ? role.data.user : address
  const abstraction = await info({ type: 'userAbstraction', user: account })
  if (abstraction === 'unifiedAccount' || abstraction === 'portfolioMargin') {
    const spot = await info({ type: 'spotClearinghouseState', user: account })
    const usdc = (spot?.balances ?? []).find((b: { coin: string }) => b.coin === 'USDC')
    return { address: account, usd: Number(usdc?.total ?? 0) }
  }
  const state = await info({ type: 'clearinghouseState', user: account })
  return { address: account, usd: Number(state?.marginSummary?.accountValue ?? 0) }
}
